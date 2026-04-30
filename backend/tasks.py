"""
Celery async tasks for DataNest
Falls back gracefully when Redis/Celery is unavailable (local dev without Docker).
"""
from .config import get_settings

settings = get_settings()

_celery_available = False
try:
    from celery import Celery as _Celery
    import redis as _redis_lib
    _r = _redis_lib.from_url(settings.REDIS_URL, socket_connect_timeout=2)
    _r.ping()
    celery_app = _Celery(
        "datanest",
        broker=settings.REDIS_URL,
        backend=settings.REDIS_URL,
    )
    _celery_available = True
except Exception:
    # Redis not available — create a stub Celery app that runs tasks inline
    class _DummyTaskSelf:
        """Dummy 'self' passed to bind=True tasks in the stub."""
        def retry(self, exc=None, countdown=0, **kw):
            if exc:
                raise exc

    _dummy_self = _DummyTaskSelf()

    def _make_stub_task(fn, bind=False):
        """Wrap fn so fn.delay(...) calls fn directly (inline, no Celery)."""
        if bind:
            fn.delay = lambda *a, **kw: fn(_dummy_self, *a, **kw)
        else:
            fn.delay = lambda *a, **kw: fn(*a, **kw)
        return fn

    class _StubCelery:
        def task(self, fn=None, *args, **kwargs):
            """
            Supports both:
              @celery_app.task          -> task(fn) directly
              @celery_app.task(bind=True) -> task(bind=True)(fn)
            """
            bind = kwargs.get("bind", False)
            if callable(fn):
                # Used as @celery_app.task without parens
                return _make_stub_task(fn, bind=False)
            # Used as @celery_app.task(...) with parens — fn is None or a keyword arg
            def decorator(f):
                return _make_stub_task(f, bind=bind)
            return decorator

        conf = type("Conf", (), {"update": lambda *a, **kw: None})()

    celery_app = _StubCelery()
    _celery_available = False
celery_app.conf.update(
    task_serializer="json",
    accept_content=["json"],
    result_serializer="json",
    timezone="Africa/Lagos",
    enable_utc=True,
    beat_schedule={
        "release-pending-earnings-daily": {
            "task": "datanest.tasks.release_pending_earnings_task",
            "schedule": 86400,  # daily
        },
    },
)


@celery_app.task(bind=True, max_retries=3)
def run_verification_task(self, dataset_id: str, file_key: str, fmt: str, metadata: dict):
    """
    Download dataset file from S3, run full verification pipeline,
    update database with results.
    """
    from .database import SyncSessionLocal
    from .models import Dataset, DatasetFile, VerificationJob
    from .storage import get_file_bytes, settings as s
    from .verification import run_verification_pipeline
    import asyncio

    db = SyncSessionLocal()
    try:
        # Fetch the verification job
        job = db.query(VerificationJob).filter(
            VerificationJob.dataset_id == dataset_id,
            VerificationJob.status == "queued",
        ).first()
        if not job:
            return

        job.status = "running"
        db.commit()

        # Download file
        file_bytes = get_file_bytes(s.S3_BUCKET_DATASETS, file_key)

        # Run checks (synchronous version for Celery)
        from .verification import (
            check_format, compute_file_hash, check_completeness,
            scan_for_pii, check_metadata_completeness, compute_auto_score
        )

        fmt_result    = check_format(file_bytes, fmt)
        file_hash     = compute_file_hash(file_bytes)
        # Duplicate check (sync)
        existing = db.query(DatasetFile).filter(
            DatasetFile.file_hash_sha256 == file_hash
        ).first()
        is_unique = existing is None

        completeness  = check_completeness(file_bytes, fmt) if fmt_result.passed else 0
        pii_result    = scan_for_pii(file_bytes, fmt) if fmt_result.passed else type('P', (), {'pii_score': 0, 'found': False, 'entities': [], 'recommendation': ''})()
        meta_score    = check_metadata_completeness(metadata)
        auto_score    = compute_auto_score(
            format_check=fmt_result.passed,
            duplicate_check=is_unique,
            completeness_score=completeness,
            pii_score=pii_result.pii_score,
            metadata_completeness=meta_score,
            row_count=fmt_result.row_count,
            description=metadata.get("description", ""),
        )

        # Update file record
        df_file = db.query(DatasetFile).filter(
            DatasetFile.dataset_id == dataset_id,
            DatasetFile.is_primary == True,
        ).first()
        if df_file:
            df_file.file_hash_sha256 = file_hash
            df_file.row_count        = fmt_result.row_count
            df_file.column_count     = fmt_result.column_count
            df_file.encoding         = fmt_result.encoding

        # Update verification job
        needs_manual = (
            pii_result.pii_score > 20 or
            (40 <= auto_score < 70) or
            metadata.get("domain", "").lower() in ("health", "medical", "legal", "financial")
        )

        job.format_check          = fmt_result.passed
        job.duplicate_check       = is_unique
        job.completeness_score    = completeness
        job.pii_scan_result       = {"found": pii_result.found, "pii_score": pii_result.pii_score, "entities": pii_result.entities}
        job.pii_score             = pii_result.pii_score
        job.metadata_completeness = meta_score
        job.auto_score            = auto_score
        job.has_pii_flag          = pii_result.found

        from datetime import datetime, timezone
        job.completed_at = datetime.now(timezone.utc)

        # Determine outcome
        if not fmt_result.passed or not is_unique:
            job.status = "rejected"
            job.rejection_reason = "Format check failed" if not fmt_result.passed else "Duplicate dataset"
            dataset = db.query(Dataset).get(dataset_id)
            if dataset:
                dataset.status = "rejected"
        elif needs_manual:
            job.status = "awaiting_manual"
            dataset = db.query(Dataset).get(dataset_id)
            if dataset:
                dataset.status = "pending_verification"
                dataset.has_pii_flag = pii_result.found
        elif auto_score >= 70:
            job.status = "approved"
            dataset = db.query(Dataset).get(dataset_id)
            if dataset:
                from datetime import datetime, timezone
                dataset.status       = "verified"
                dataset.verified_at  = datetime.now(timezone.utc)
                dataset.published_at = datetime.now(timezone.utc)
                dataset.verification_score = auto_score
        else:
            job.status = "rejected"
            job.rejection_reason = f"Verification score too low ({auto_score}/100). Please improve your dataset documentation."
            dataset = db.query(Dataset).get(dataset_id)
            if dataset:
                dataset.status = "rejected"

        db.commit()

        # Generate thumbnail and sample asynchronously
        generate_assets_task.delay(dataset_id, file_key, fmt)

    except Exception as exc:
        db.rollback()
        job.status = "rejected"
        job.rejection_reason = f"Verification error: {str(exc)}"
        db.commit()
        raise self.retry(exc=exc, countdown=60)
    finally:
        db.close()


@celery_app.task
def generate_assets_task(dataset_id: str, file_key: str, fmt: str):
    """Generate thumbnail and CSV sample preview in background."""
    from .database import SyncSessionLocal
    from .models import Dataset
    from .storage import (
        get_file_bytes, generate_thumbnail_from_csv,
        extract_csv_sample, settings as s
    )

    db = SyncSessionLocal()
    try:
        file_bytes = get_file_bytes(s.S3_BUCKET_DATASETS, file_key)
        dataset = db.query(Dataset).get(dataset_id)
        if not dataset:
            return

        thumbnail_key = generate_thumbnail_from_csv(file_bytes, dataset_id)
        if thumbnail_key:
            dataset.thumbnail_path = thumbnail_key

        if fmt in ("csv", "xlsx", "xls", "sav"):
            sample_key = extract_csv_sample(file_bytes, dataset_id)
            if sample_key:
                dataset.sample_file_path = sample_key

        db.commit()
    except Exception:
        db.rollback()
    finally:
        db.close()


@celery_app.task
def release_pending_earnings_task():
    """Daily: release held earnings to seller balances."""
    from .database import SyncSessionLocal
    from .models import SellerWallet, WalletTransaction
    from datetime import datetime, timezone, timedelta
    from .config import get_settings
    settings = get_settings()

    db = SyncSessionLocal()
    try:
        cutoff = datetime.now(timezone.utc) - timedelta(days=settings.EARNINGS_HOLD_DAYS)
        txs = db.query(WalletTransaction).filter(
            WalletTransaction.type == "credit_sale",
            WalletTransaction.created_at <= cutoff,
        ).all()

        for tx in txs:
            wallet = db.query(SellerWallet).get(tx.wallet_id)
            if wallet and wallet.pending_naira > 0:
                from decimal import Decimal
                release = min(tx.amount_naira, wallet.pending_naira)
                wallet.pending_naira -= release
                wallet.balance_naira = (wallet.balance_naira or Decimal("0")) + release

        db.commit()
    except Exception:
        db.rollback()
    finally:
        db.close()
