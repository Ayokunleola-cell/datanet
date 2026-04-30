"""
DataNest - SQLAlchemy ORM Models
All marketplace tables + relationships
Supports both PostgreSQL (production) and SQLite (local dev)
"""
import uuid
from datetime import datetime
from sqlalchemy import (
    Column, String, Text, Integer, SmallInteger, Numeric, Boolean,
    DateTime, ForeignKey, BigInteger, UniqueConstraint, JSON
)
from sqlalchemy.orm import relationship, DeclarativeBase
from sqlalchemy.sql import func
from .config import get_settings

settings = get_settings()
_is_postgres = not settings.DATABASE_URL.startswith("sqlite")

# Use JSONB for PostgreSQL, JSON for SQLite
if _is_postgres:
    try:
        from sqlalchemy.dialects.postgresql import UUID as PG_UUID, JSONB
        _UUID = PG_UUID(as_uuid=True)
        _JSONB = JSONB
    except Exception:
        _UUID = None
        _JSONB = JSON
else:
    _UUID = None
    _JSONB = JSON


def _uuid_col(primary_key=False, nullable=True, fk=None, default=True):
    """Return a UUID-compatible column that works on both PostgreSQL and SQLite."""
    kwargs = dict(nullable=nullable)
    if primary_key:
        kwargs["primary_key"] = True
    if default:
        kwargs["default"] = lambda: str(uuid.uuid4())
    if fk:
        return Column(String(36), ForeignKey(fk), **kwargs)
    if primary_key:
        return Column(String(36), **kwargs)
    return Column(String(36), **kwargs)


class Base(DeclarativeBase):
    pass


# ─── Enums ───────────────────────────────────────────────────────────────────
class DatasetStatus:
    DRAFT = "draft"; PENDING = "pending_verification"; VERIFIED = "verified"
    REJECTED = "rejected"; SUSPENDED = "suspended"; ARCHIVED = "archived"

class PurchaseStatus:
    PENDING = "pending"; COMPLETED = "completed"
    REFUNDED = "refunded"; DISPUTED = "disputed"

class SellerVerifStatus:
    UNVERIFIED = "unverified"; PENDING = "pending"
    VERIFIED = "verified"; SUSPENDED = "suspended"


# ─── Models ──────────────────────────────────────────────────────────────────
class User(Base):
    __tablename__ = "users"
    id          = Column(String(36), primary_key=True, default=lambda: str(uuid.uuid4()))
    email       = Column(String(255), unique=True, nullable=False)
    full_name   = Column(String(255))
    institution = Column(String(255))
    role        = Column(String(30), default="student")
    username    = Column(String(100), unique=True)
    bio         = Column(Text)
    avatar_path = Column(Text)
    hashed_password = Column(String(255))
    created_at  = Column(DateTime(timezone=True), server_default=func.now())

    datasets     = relationship("Dataset", back_populates="seller")
    wallet       = relationship("SellerWallet", back_populates="user", uselist=False)
    purchases    = relationship("Purchase", foreign_keys="Purchase.buyer_id", back_populates="buyer")
    verification = relationship(
        "SellerVerification",
        primaryjoin="SellerVerification.user_id == User.id",
        back_populates="user",
        uselist=False,
        viewonly=False,
    )


class Dataset(Base):
    __tablename__ = "datasets"
    id                  = Column(String(36), primary_key=True, default=lambda: str(uuid.uuid4()))
    seller_id           = Column(String(36), ForeignKey("users.id"), nullable=True)
    title               = Column(String(200), nullable=False)
    slug                = Column(String(250), unique=True, nullable=False, index=True)
    description         = Column(Text)
    domain              = Column(String(100))
    sub_domain          = Column(String(100))
    country             = Column(String(100))
    collection_method   = Column(String(50))
    year_collected      = Column(SmallInteger)
    sample_size         = Column(Integer)
    primary_file_path   = Column(Text)
    thumbnail_path      = Column(Text)
    sample_file_path    = Column(Text)
    price_naira         = Column(Numeric(10,2), default=0.00)
    price_usd           = Column(Numeric(10,2), default=0.00)
    license             = Column(String(50), default="CC-BY")
    status              = Column(String(30), default="draft")
    visibility          = Column(String(20), default="public")
    verification_score  = Column(SmallInteger, default=0)
    tags                = Column(JSON, default=list)
    has_pii_flag        = Column(Boolean, default=False)
    pii_review_notes    = Column(Text)
    download_count      = Column(Integer, default=0)
    purchase_count      = Column(Integer, default=0)
    view_count          = Column(Integer, default=0)
    average_rating      = Column(Numeric(3,2), default=0.00)
    featured            = Column(Boolean, default=False)
    doi                 = Column(String(100))
    from_survey_id      = Column(String(36), nullable=True)
    created_at          = Column(DateTime(timezone=True), server_default=func.now())
    verified_at         = Column(DateTime(timezone=True))
    published_at        = Column(DateTime(timezone=True))

    seller            = relationship("User", back_populates="datasets")
    files             = relationship("DatasetFile", back_populates="dataset", cascade="all, delete-orphan")
    verification_jobs = relationship("VerificationJob", back_populates="dataset", cascade="all, delete-orphan")
    purchases         = relationship("Purchase", back_populates="dataset")
    reviews           = relationship("DatasetReview", back_populates="dataset", cascade="all, delete-orphan")
    questions         = relationship("DatasetQuestion", back_populates="dataset", cascade="all, delete-orphan")


class DatasetFile(Base):
    __tablename__ = "dataset_files"
    id               = Column(String(36), primary_key=True, default=lambda: str(uuid.uuid4()))
    dataset_id       = Column(String(36), ForeignKey("datasets.id"), nullable=False)
    format           = Column(String(20), nullable=False)
    file_path        = Column(Text, nullable=False)
    file_size_bytes  = Column(BigInteger)
    file_hash_sha256 = Column(String(64))
    row_count        = Column(Integer)
    column_count     = Column(Integer)
    encoding         = Column(String(30))
    is_primary       = Column(Boolean, default=False)
    download_count   = Column(Integer, default=0)
    created_at       = Column(DateTime(timezone=True), server_default=func.now())

    dataset = relationship("Dataset", back_populates="files")


class VerificationJob(Base):
    __tablename__ = "verification_jobs"
    id                    = Column(String(36), primary_key=True, default=lambda: str(uuid.uuid4()))
    dataset_id            = Column(String(36), ForeignKey("datasets.id"), nullable=False)
    triggered_by          = Column(String(30), default="upload")
    status                = Column(String(30), default="queued")
    auto_score            = Column(SmallInteger, default=0)
    format_check          = Column(Boolean)
    completeness_score    = Column(SmallInteger)
    duplicate_check       = Column(Boolean)
    pii_scan_result       = Column(JSON)
    pii_score             = Column(SmallInteger, default=0)
    metadata_completeness = Column(SmallInteger, default=0)
    manual_reviewer_id    = Column(String(36), ForeignKey("users.id"), nullable=True)
    manual_review_notes   = Column(Text)
    rejection_reason      = Column(Text)
    created_at            = Column(DateTime(timezone=True), server_default=func.now())
    completed_at          = Column(DateTime(timezone=True))

    dataset = relationship("Dataset", back_populates="verification_jobs")


class Purchase(Base):
    __tablename__ = "purchases"
    id                    = Column(String(36), primary_key=True, default=lambda: str(uuid.uuid4()))
    buyer_id              = Column(String(36), ForeignKey("users.id"), nullable=False)
    dataset_id            = Column(String(36), ForeignKey("datasets.id"), nullable=False)
    price_paid_naira      = Column(Numeric(10,2), default=0.00)
    platform_fee_naira    = Column(Numeric(10,2), default=0.00)
    seller_earnings_naira = Column(Numeric(10,2), default=0.00)
    payment_provider      = Column(String(30))
    payment_reference     = Column(String(200))
    status                = Column(String(20), default="pending")
    download_token        = Column(String(100), unique=True)
    downloaded_at         = Column(DateTime(timezone=True))
    pushed_to_pipeline    = Column(Boolean, default=False)
    pipeline_job_id       = Column(String(36), nullable=True)
    created_at            = Column(DateTime(timezone=True), server_default=func.now())

    buyer   = relationship("User", foreign_keys=[buyer_id], back_populates="purchases")
    dataset = relationship("Dataset", back_populates="purchases")


class SellerWallet(Base):
    __tablename__ = "seller_wallets"
    id                    = Column(String(36), primary_key=True, default=lambda: str(uuid.uuid4()))
    user_id               = Column(String(36), ForeignKey("users.id"), unique=True, nullable=False)
    balance_naira         = Column(Numeric(12,2), default=0.00)
    pending_naira         = Column(Numeric(12,2), default=0.00)
    total_earned_naira    = Column(Numeric(12,2), default=0.00)
    total_withdrawn_naira = Column(Numeric(12,2), default=0.00)
    bank_name             = Column(String(100))
    account_number        = Column(String(200))
    account_name          = Column(String(200))
    verified_bank         = Column(Boolean, default=False)
    last_payout_at        = Column(DateTime(timezone=True))

    user         = relationship("User", back_populates="wallet")
    transactions = relationship("WalletTransaction", back_populates="wallet", cascade="all, delete-orphan")


class WalletTransaction(Base):
    __tablename__ = "wallet_transactions"
    id            = Column(String(36), primary_key=True, default=lambda: str(uuid.uuid4()))
    wallet_id     = Column(String(36), ForeignKey("seller_wallets.id"), nullable=False)
    type          = Column(String(30), nullable=False)
    amount_naira  = Column(Numeric(10,2), nullable=False)
    reference_id  = Column(String(36))
    description   = Column(Text)
    balance_after = Column(Numeric(12,2))
    created_at    = Column(DateTime(timezone=True), server_default=func.now())

    wallet = relationship("SellerWallet", back_populates="transactions")


class DatasetReview(Base):
    __tablename__ = "dataset_reviews"
    __table_args__ = (UniqueConstraint("dataset_id", "reviewer_id"),)
    id                = Column(String(36), primary_key=True, default=lambda: str(uuid.uuid4()))
    dataset_id        = Column(String(36), ForeignKey("datasets.id"), nullable=False)
    reviewer_id       = Column(String(36), ForeignKey("users.id"), nullable=False)
    rating            = Column(SmallInteger, nullable=False)
    title             = Column(String(200))
    body              = Column(Text)
    used_for          = Column(String(50))
    verified_purchase = Column(Boolean, default=False)
    helpful_count     = Column(Integer, default=0)
    seller_reply      = Column(Text)
    created_at        = Column(DateTime(timezone=True), server_default=func.now())

    dataset  = relationship("Dataset", back_populates="reviews")
    reviewer = relationship("User", foreign_keys=[reviewer_id])


class DatasetCollection(Base):
    __tablename__ = "dataset_collections"
    id                 = Column(String(36), primary_key=True, default=lambda: str(uuid.uuid4()))
    creator_id         = Column(String(36), ForeignKey("users.id"), nullable=False)
    title              = Column(String(200), nullable=False)
    description        = Column(Text)
    cover_image_path   = Column(Text)
    is_curated         = Column(Boolean, default=False)
    dataset_ids        = Column(JSON, default=list)
    price_bundle_naira = Column(Numeric(10,2), default=0.00)
    created_at         = Column(DateTime(timezone=True), server_default=func.now())


class SellerVerification(Base):
    __tablename__ = "seller_verifications"
    id                = Column(String(36), primary_key=True, default=lambda: str(uuid.uuid4()))
    user_id           = Column(String(36), ForeignKey("users.id"), unique=True, nullable=False)
    status            = Column(String(20), default="unverified")
    verification_type = Column(String(30))
    institution_name  = Column(String(200))
    matric_number     = Column(String(100))
    id_document_path  = Column(Text)
    verified_by       = Column(String(36), ForeignKey("users.id"), nullable=True)
    verified_at       = Column(DateTime(timezone=True))
    rejection_reason  = Column(Text)

    user       = relationship(
        "User",
        primaryjoin="SellerVerification.user_id == User.id",
        back_populates="verification",
    )
    verifier   = relationship(
        "User",
        primaryjoin="SellerVerification.verified_by == User.id",
        foreign_keys="[SellerVerification.verified_by]",
    )


class DatasetWishlist(Base):
    __tablename__ = "dataset_wishlists"
    __table_args__ = (UniqueConstraint("user_id", "dataset_id"),)
    id         = Column(String(36), primary_key=True, default=lambda: str(uuid.uuid4()))
    user_id    = Column(String(36), ForeignKey("users.id"), nullable=False)
    dataset_id = Column(String(36), ForeignKey("datasets.id"), nullable=False)
    created_at = Column(DateTime(timezone=True), server_default=func.now())


class DatasetQuestion(Base):
    __tablename__ = "dataset_questions"
    id          = Column(String(36), primary_key=True, default=lambda: str(uuid.uuid4()))
    dataset_id  = Column(String(36), ForeignKey("datasets.id"), nullable=False)
    asker_id    = Column(String(36), ForeignKey("users.id"), nullable=False)
    question    = Column(Text, nullable=False)
    answer      = Column(Text)
    answered_at = Column(DateTime(timezone=True))
    is_public   = Column(Boolean, default=True)
    created_at  = Column(DateTime(timezone=True), server_default=func.now())

    dataset = relationship("Dataset", back_populates="questions")
    asker   = relationship("User", foreign_keys=[asker_id])


class DataRequest(Base):
    __tablename__ = "data_requests"
    id           = Column(String(36), primary_key=True, default=lambda: str(uuid.uuid4()))
    requester_id = Column(String(36), ForeignKey("users.id"), nullable=False)
    title        = Column(String(200), nullable=False)
    description  = Column(Text)
    domain       = Column(String(100))
    budget_naira = Column(Numeric(10,2))
    status       = Column(String(20), default="open")
    created_at   = Column(DateTime(timezone=True), server_default=func.now())
