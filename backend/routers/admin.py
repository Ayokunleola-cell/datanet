"""
Admin endpoints — verification queue, platform management
"""
from datetime import datetime, timezone
from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select, func
from sqlalchemy.orm import selectinload

from ..database import get_db
from ..models import (
    Dataset, VerificationJob, SellerVerification, User,
    Purchase, DatasetCollection
)
from ..schemas import AdminVerifyAction, CollectionCreate, CollectionOut
from ..auth import require_admin
from ..config import get_settings

router = APIRouter(prefix="/api/admin/market", tags=["admin"])
settings = get_settings()


@router.get("/verification-queue")
async def verification_queue(
    admin: User = Depends(require_admin),
    db: AsyncSession = Depends(get_db),
):
    result = await db.execute(
        select(VerificationJob)
        .options(selectinload(VerificationJob.dataset))
        .where(VerificationJob.status == "awaiting_manual")
        .order_by(VerificationJob.created_at.asc())
    )
    jobs = result.scalars().all()
    return [
        {
            "job_id": str(j.id),
            "dataset_id": str(j.dataset_id),
            "dataset_title": j.dataset.title if j.dataset else "—",
            "auto_score": j.auto_score,
            "pii_score": j.pii_score,
            "pii_scan_result": j.pii_scan_result,
            "metadata_completeness": j.metadata_completeness,
            "created_at": j.created_at.isoformat(),
        }
        for j in jobs
    ]


@router.post("/datasets/{dataset_id}/approve")
async def approve_dataset(
    dataset_id: str,
    body: AdminVerifyAction,
    admin: User = Depends(require_admin),
    db: AsyncSession = Depends(get_db),
):
    dataset = await db.get(Dataset, dataset_id)
    if not dataset:
        raise HTTPException(404, "Dataset not found")

    now = datetime.now(timezone.utc)
    dataset.status       = "verified"
    dataset.verified_at  = now
    dataset.published_at = now

    # Update verification job
    result = await db.execute(
        select(VerificationJob)
        .where(VerificationJob.dataset_id == dataset_id)
        .order_by(VerificationJob.created_at.desc())
    )
    job = result.scalars().first()
    if job:
        job.status              = "approved"
        job.manual_reviewer_id  = admin.id
        job.manual_review_notes = body.notes
        job.completed_at        = now

    await db.commit()
    return {"ok": True, "dataset_id": dataset_id}


@router.post("/datasets/{dataset_id}/reject")
async def reject_dataset(
    dataset_id: str,
    body: AdminVerifyAction,
    admin: User = Depends(require_admin),
    db: AsyncSession = Depends(get_db),
):
    dataset = await db.get(Dataset, dataset_id)
    if not dataset:
        raise HTTPException(404, "Dataset not found")

    dataset.status = "rejected"

    result = await db.execute(
        select(VerificationJob)
        .where(VerificationJob.dataset_id == dataset_id)
        .order_by(VerificationJob.created_at.desc())
    )
    job = result.scalars().first()
    if job:
        job.status              = "rejected"
        job.manual_reviewer_id  = admin.id
        job.manual_review_notes = body.notes
        job.rejection_reason    = body.rejection_reason
        job.completed_at        = datetime.now(timezone.utc)

    await db.commit()
    return {"ok": True}


@router.post("/datasets/{dataset_id}/suspend")
async def suspend_dataset(
    dataset_id: str,
    admin: User = Depends(require_admin),
    db: AsyncSession = Depends(get_db),
):
    dataset = await db.get(Dataset, dataset_id)
    if not dataset:
        raise HTTPException(404, "Dataset not found")
    dataset.status = "suspended"
    await db.commit()
    return {"ok": True}


@router.post("/featured/{dataset_id}")
async def toggle_featured(
    dataset_id: str,
    admin: User = Depends(require_admin),
    db: AsyncSession = Depends(get_db),
):
    dataset = await db.get(Dataset, dataset_id)
    if not dataset:
        raise HTTPException(404, "Dataset not found")
    dataset.featured = not dataset.featured
    await db.commit()
    return {"ok": True, "featured": dataset.featured}


@router.get("/sellers")
async def list_sellers(
    admin: User = Depends(require_admin),
    db: AsyncSession = Depends(get_db),
):
    result = await db.execute(
        select(User)
        .options(selectinload(User.verification))
        .where(User.role.in_(["student", "researcher"]))
        .order_by(User.created_at.desc())
        .limit(100)
    )
    users = result.scalars().all()
    return [
        {
            "id": str(u.id),
            "full_name": u.full_name,
            "email": u.email,
            "institution": u.institution,
            "verification_status": u.verification.status if u.verification else "unverified",
        }
        for u in users
    ]


@router.post("/sellers/{user_id}/suspend")
async def suspend_seller(
    user_id: str,
    admin: User = Depends(require_admin),
    db: AsyncSession = Depends(get_db),
):
    user = await db.get(User, user_id)
    if not user:
        raise HTTPException(404, "User not found")
    # In production: set an is_suspended flag on User model
    return {"ok": True, "message": f"Seller {user.full_name} suspended"}


@router.get("/analytics")
async def platform_analytics(
    admin: User = Depends(require_admin),
    db: AsyncSession = Depends(get_db),
):
    """Platform-wide revenue and usage metrics."""
    datasets_result = await db.execute(
        select(
            func.count(Dataset.id).label("total"),
            func.count(Dataset.id).filter(Dataset.status == "verified").label("verified"),
            func.count(Dataset.id).filter(Dataset.status == "pending_verification").label("pending"),
        )
    )
    ds = datasets_result.one()

    purchases_result = await db.execute(
        select(
            func.count(Purchase.id).label("total_purchases"),
            func.sum(Purchase.price_paid_naira).label("gmv"),
            func.sum(Purchase.platform_fee_naira).label("platform_revenue"),
        ).where(Purchase.status == "completed")
    )
    purch = purchases_result.one()

    return {
        "datasets": {
            "total": ds.total,
            "verified": ds.verified,
            "pending_review": ds.pending,
        },
        "purchases": {
            "total": purch.total_purchases or 0,
            "gmv_naira": float(purch.gmv or 0),
            "platform_revenue_naira": float(purch.platform_revenue or 0),
        },
    }


@router.post("/collections", response_model=CollectionOut, status_code=201)
async def create_collection(
    body: CollectionCreate,
    admin: User = Depends(require_admin),
    db: AsyncSession = Depends(get_db),
):
    col = DatasetCollection(
        creator_id=admin.id,
        is_curated=True,
        **body.model_dump(),
    )
    db.add(col)
    await db.commit()
    await db.refresh(col)
    return col


@router.post("/sellers/{user_id}/verify")
async def admin_verify_seller(
    user_id: str,
    body: AdminVerifyAction,
    admin: User = Depends(require_admin),
    db: AsyncSession = Depends(get_db),
):
    result = await db.execute(
        select(SellerVerification).where(SellerVerification.user_id == user_id)
    )
    verif = result.scalar_one_or_none()
    if not verif:
        raise HTTPException(404, "Verification record not found")

    if body.action == "approve":
        verif.status      = "verified"
        verif.verified_by = admin.id
        verif.verified_at = datetime.now(timezone.utc)
    elif body.action == "reject":
        verif.status            = "unverified"
        verif.rejection_reason  = body.rejection_reason
    else:
        raise HTTPException(400, "Invalid action")

    await db.commit()
    return {"ok": True, "status": verif.status}
