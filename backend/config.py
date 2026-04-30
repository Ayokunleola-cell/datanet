"""DataNest configuration — reads from environment variables"""
from pydantic_settings import BaseSettings
from functools import lru_cache
from pathlib import Path

# Resolve .env path relative to this file (backend/.env) so it works
# regardless of the working directory the server is launched from.
_ENV_FILE = Path(__file__).parent / ".env"


class Settings(BaseSettings):
    # App
    APP_NAME: str = "DataNest"
    DEBUG: bool = False
    SECRET_KEY: str = "change-me-in-production-use-secrets"
    ALGORITHM: str = "HS256"
    ACCESS_TOKEN_EXPIRE_MINUTES: int = 60 * 24  # 24 hours

    # Database
    DATABASE_URL: str = f"sqlite+aiosqlite:///{Path(__file__).parent}/datanest_local.db"
    DATABASE_URL_SYNC: str = f"sqlite:///{Path(__file__).parent}/datanest_local.db"

    # Redis
    REDIS_URL: str = "redis://localhost:6379/0"

    # S3 / Storage
    S3_ENDPOINT_URL: str = "http://localhost:9000"
    S3_ACCESS_KEY: str = "minioadmin"
    S3_SECRET_KEY: str = "minioadmin"
    S3_BUCKET_DATASETS: str = "datanest-datasets"
    S3_BUCKET_THUMBNAILS: str = "datanest-thumbnails"
    S3_BUCKET_SAMPLES: str = "datanest-samples"
    S3_BUCKET_ID_DOCS: str = "datanest-id-docs"
    S3_REGION: str = "us-east-1"

    # Paystack
    PAYSTACK_SECRET_KEY: str = ""
    PAYSTACK_PUBLIC_KEY: str = ""
    PAYSTACK_CALLBACK_URL: str = "http://localhost:8000/api/market/purchases/verify"

    # Stripe
    STRIPE_SECRET_KEY: str = ""
    STRIPE_WEBHOOK_SECRET: str = ""

    # Platform fees
    PLATFORM_FEE_PERCENT: float = 15.0
    EARNINGS_HOLD_DAYS: int = 7
    MIN_WITHDRAWAL_NAIRA: float = 1000.0

    # Meilisearch
    MEILISEARCH_URL: str = "http://localhost:7700"
    MEILISEARCH_API_KEY: str = ""

    # File limits
    MAX_FILE_SIZE_MB: int = 500
    MAX_IMAGE_SIZE_MB: int = 20
    SAMPLE_PREVIEW_ROWS: int = 10

    # Email
    SENDGRID_API_KEY: str = ""
    FROM_EMAIL: str = "noreply@datanest.local"

    # Frontend URL
    FRONTEND_URL: str = "http://localhost:3000"
    PORTAL_URL: str = "http://localhost:3000"

    class Config:
        env_file = str(_ENV_FILE)
        env_file_encoding = "utf-8"


@lru_cache()
def get_settings() -> Settings:
    return Settings()

