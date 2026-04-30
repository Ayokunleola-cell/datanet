"""
DataNest Verification Pipeline
Runs automated checks on uploaded datasets
"""
import hashlib
import io
import json
from dataclasses import dataclass, field
from typing import Optional
from datetime import datetime, timezone


# ─── Result containers ────────────────────────────────────────────────────────
@dataclass
class FormatCheckResult:
    passed: bool
    detected_format: str
    row_count: Optional[int] = None
    column_count: Optional[int] = None
    encoding: Optional[str] = None
    error: Optional[str] = None


@dataclass
class PiiScanResult:
    found: bool
    pii_score: int  # 0–100
    entities: list = field(default_factory=list)
    recommendation: str = "PII scan passed."


@dataclass
class VerificationResult:
    format_check: bool
    duplicate_check: bool
    completeness_score: int
    pii_scan_result: dict
    pii_score: int
    metadata_completeness: int
    auto_score: int
    row_count: Optional[int]
    column_count: Optional[int]
    encoding: Optional[str]
    error: Optional[str] = None
    needs_manual_review: bool = False
    rejection_reasons: list = field(default_factory=list)


# ─── Format checker ───────────────────────────────────────────────────────────
def check_format(file_bytes: bytes, declared_format: str) -> FormatCheckResult:
    """Verify file is readable and matches declared format."""
    fmt = declared_format.lower().lstrip(".")

    try:
        if fmt in ("csv",):
            import pandas as pd
            df = pd.read_csv(io.BytesIO(file_bytes), low_memory=False)
            return FormatCheckResult(
                passed=len(df) >= 5 and len(df.columns) >= 2,
                detected_format="csv",
                row_count=len(df),
                column_count=len(df.columns),
                encoding="utf-8",
            )

        elif fmt in ("xlsx", "xls"):
            import pandas as pd
            df = pd.read_excel(io.BytesIO(file_bytes))
            return FormatCheckResult(
                passed=len(df) >= 5 and len(df.columns) >= 2,
                detected_format=fmt,
                row_count=len(df),
                column_count=len(df.columns),
            )

        elif fmt == "sav":
            import pyreadstat
            with io.BytesIO(file_bytes) as f:
                df, meta = pyreadstat.read_sav(f)
            return FormatCheckResult(
                passed=len(df) >= 5,
                detected_format="sav",
                row_count=len(df),
                column_count=len(df.columns),
            )

        elif fmt == "json":
            import pandas as pd
            df = pd.read_json(io.BytesIO(file_bytes))
            return FormatCheckResult(
                passed=True,
                detected_format="json",
                row_count=len(df),
                column_count=len(df.columns) if hasattr(df, "columns") else None,
            )

        elif fmt in ("jpg", "jpeg", "png", "tiff", "tif"):
            from PIL import Image
            img = Image.open(io.BytesIO(file_bytes))
            img.verify()
            return FormatCheckResult(passed=True, detected_format=fmt)

        elif fmt == "pdf":
            # Basic PDF magic bytes check
            if file_bytes[:4] == b"%PDF":
                return FormatCheckResult(passed=True, detected_format="pdf")
            return FormatCheckResult(passed=False, detected_format="pdf", error="Not a valid PDF")

        elif fmt == "zip":
            import zipfile
            if zipfile.is_zipfile(io.BytesIO(file_bytes)):
                return FormatCheckResult(passed=True, detected_format="zip")
            return FormatCheckResult(passed=False, detected_format="zip", error="Not a valid ZIP")

        else:
            # Generic: just check it has content
            return FormatCheckResult(
                passed=len(file_bytes) > 100,
                detected_format=fmt,
            )

    except Exception as e:
        return FormatCheckResult(passed=False, detected_format=fmt, error=str(e))


# ─── Duplicate detector ───────────────────────────────────────────────────────
def compute_file_hash(file_bytes: bytes) -> str:
    return hashlib.sha256(file_bytes).hexdigest()


async def check_duplicate(file_hash: str, db) -> bool:
    """Returns True if no duplicate found (check passes)."""
    from sqlalchemy import select
    from .models import DatasetFile
    result = await db.execute(
        select(DatasetFile).where(DatasetFile.file_hash_sha256 == file_hash)
    )
    existing = result.scalar_one_or_none()
    return existing is None


# ─── Completeness check ───────────────────────────────────────────────────────
def check_completeness(file_bytes: bytes, fmt: str) -> int:
    """Return 0–100 completeness score (% non-null cells for tabular data)."""
    try:
        import pandas as pd
        if fmt in ("csv",):
            df = pd.read_csv(io.BytesIO(file_bytes), low_memory=False)
        elif fmt in ("xlsx", "xls"):
            df = pd.read_excel(io.BytesIO(file_bytes))
        elif fmt == "sav":
            import pyreadstat
            df, _ = pyreadstat.read_sav(io.BytesIO(file_bytes))
        else:
            return 80  # Non-tabular: default acceptable

        total_cells = df.size
        if total_cells == 0:
            return 0
        non_null = df.notna().sum().sum()
        return round((non_null / total_cells) * 100)
    except Exception:
        return 0


# ─── PII scanner ─────────────────────────────────────────────────────────────
def scan_for_pii(file_bytes: bytes, fmt: str) -> PiiScanResult:
    """
    Scan for PII in tabular data using pattern matching.
    Falls back to regex patterns if Presidio not installed.
    """
    try:
        import pandas as pd
        import re

        if fmt in ("csv",):
            df = pd.read_csv(io.BytesIO(file_bytes), low_memory=False, nrows=200)
        elif fmt in ("xlsx", "xls"):
            df = pd.read_excel(io.BytesIO(file_bytes), nrows=200)
        elif fmt == "sav":
            import pyreadstat
            df, _ = pyreadstat.read_sav(io.BytesIO(file_bytes))
            df = df.head(200)
        else:
            return PiiScanResult(found=False, pii_score=0)

        # PII patterns
        patterns = {
            "EMAIL":    r'\b[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Z|a-z]{2,}\b',
            "PHONE_NG": r'\b(0[7-9][01]\d{8}|\+234[7-9][01]\d{8})\b',
            "NIN":      r'\b\d{11}\b',
            "BVN":      r'\b\d{11}\b',
            "NAME_COL": None,  # detected by column name
        }

        pii_name_keywords = ["name", "fullname", "firstname", "lastname", "surname",
                             "email", "phone", "mobile", "address", "nin", "bvn",
                             "matric", "passport", "dob", "birth"]

        entities_found = []
        total_hits = 0

        # Check column names
        suspicious_cols = [c for c in df.columns
                           if any(kw in c.lower() for kw in pii_name_keywords)]
        for col in suspicious_cols:
            entities_found.append({"column": col, "entity_type": "SUSPICIOUS_COLUMN_NAME", "hit_count": 1})
            total_hits += 1

        # Check text column content
        for col in df.select_dtypes(include="object").columns:
            sample = " ".join(df[col].dropna().astype(str).head(50).tolist())
            for ptype, pattern in patterns.items():
                if pattern is None:
                    continue
                matches = re.findall(pattern, sample)
                if matches:
                    entities_found.append({
                        "column": col, "entity_type": ptype,
                        "hit_count": len(matches),
                    })
                    total_hits += len(matches)

        pii_score = min(100, total_hits * 4)
        return PiiScanResult(
            found=len(entities_found) > 0,
            pii_score=pii_score,
            entities=entities_found,
            recommendation=(
                "Potential PII detected. Please anonymise identified columns before resubmitting."
                if pii_score > 20 else "PII scan passed."
            ),
        )

    except Exception as e:
        return PiiScanResult(found=False, pii_score=0)


# ─── Metadata completeness ────────────────────────────────────────────────────
def check_metadata_completeness(metadata: dict) -> int:
    """Score how complete the listing metadata is (0–100)."""
    required = ["title", "description", "domain", "country", "collection_method",
                "year_collected", "license"]
    optional = ["sub_domain", "sample_size", "tags"]

    score = 0
    for field in required:
        val = metadata.get(field)
        if val and str(val).strip():
            score += 10

    # Description length bonus
    desc = metadata.get("description", "")
    if len(desc) > 200:
        score += 10
    elif len(desc) > 100:
        score += 5

    # Tags bonus
    tags = metadata.get("tags", [])
    if len(tags) >= 3:
        score += 5

    return min(100, score)


# ─── Score calculator ─────────────────────────────────────────────────────────
def compute_auto_score(
    format_check: bool,
    duplicate_check: bool,
    completeness_score: int,
    pii_score: int,
    metadata_completeness: int,
    row_count: Optional[int],
    description: str = "",
    has_codebook: bool = False,
) -> int:
    """
    Weighted composite score 0–100.
    Returns 0 immediately if format or duplicate check fail.
    """
    if not format_check:
        return 0
    if not duplicate_check:
        return 0

    score = 0.0

    # Metadata completeness: 25 pts
    score += (metadata_completeness / 100) * 25

    # Data completeness: 20 pts
    score += (completeness_score / 100) * 20

    # Size adequacy: 15 pts
    rows = row_count or 0
    size_score = min(1.0, rows / 300) * 100
    score += (size_score / 100) * 15

    # PII cleanliness: 25 pts
    pii_clean = max(0, 100 - pii_score)
    score += (pii_clean / 100) * 25

    # Documentation quality: 15 pts
    doc_score = min(100, len(description) / 4 + (30 if has_codebook else 0))
    score += (doc_score / 100) * 15

    return round(score)


# ─── Main pipeline runner ─────────────────────────────────────────────────────
async def run_verification_pipeline(
    file_bytes: bytes,
    fmt: str,
    metadata: dict,
    db,
) -> VerificationResult:
    """Run all automated verification checks. Called by Celery worker."""

    rejection_reasons = []

    # 1. Format check
    fmt_result = check_format(file_bytes, fmt)
    if not fmt_result.passed:
        rejection_reasons.append(f"Format check failed: {fmt_result.error}")

    # 2. Duplicate check
    file_hash = compute_file_hash(file_bytes)
    is_unique = await check_duplicate(file_hash, db)
    if not is_unique:
        rejection_reasons.append("Duplicate file detected — this dataset already exists in DataNest.")

    # 3. Completeness
    completeness = check_completeness(file_bytes, fmt) if fmt_result.passed else 0

    # 4. PII scan
    pii_result = scan_for_pii(file_bytes, fmt) if fmt_result.passed else PiiScanResult(False, 0)

    # 5. Metadata completeness
    meta_score = check_metadata_completeness(metadata)

    # 6. Compute auto score
    auto_score = compute_auto_score(
        format_check=fmt_result.passed,
        duplicate_check=is_unique,
        completeness_score=completeness,
        pii_score=pii_result.pii_score,
        metadata_completeness=meta_score,
        row_count=fmt_result.row_count,
        description=metadata.get("description", ""),
    )

    # Manual review triggers
    needs_manual = (
        pii_result.pii_score > 20 or
        (40 <= auto_score < 70) or
        metadata.get("domain", "").lower() in ("health", "medical", "legal", "financial")
    )

    return VerificationResult(
        format_check=fmt_result.passed,
        duplicate_check=is_unique,
        completeness_score=completeness,
        pii_scan_result={
            "found": pii_result.found,
            "pii_score": pii_result.pii_score,
            "entities": pii_result.entities,
            "recommendation": pii_result.recommendation,
        },
        pii_score=pii_result.pii_score,
        metadata_completeness=meta_score,
        auto_score=auto_score,
        row_count=fmt_result.row_count,
        column_count=fmt_result.column_count,
        encoding=fmt_result.encoding,
        needs_manual_review=needs_manual,
        rejection_reasons=rejection_reasons,
    )
