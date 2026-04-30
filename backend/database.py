"""Database session factory — supports both PostgreSQL (async) and SQLite (dev/local)"""
from sqlalchemy.ext.asyncio import create_async_engine, AsyncSession, async_sessionmaker
from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker
from .config import get_settings
from .models import Base

settings = get_settings()

_is_sqlite = settings.DATABASE_URL.startswith("sqlite")

# Async engine (FastAPI endpoints)
connect_args = {"check_same_thread": False} if _is_sqlite else {}
async_engine = create_async_engine(
    settings.DATABASE_URL,
    echo=settings.DEBUG,
    connect_args=connect_args,
)
AsyncSessionLocal = async_sessionmaker(async_engine, expire_on_commit=False)

# Sync engine (Celery workers)
sync_connect_args = {"check_same_thread": False} if "sqlite" in settings.DATABASE_URL_SYNC else {}
sync_engine = create_engine(settings.DATABASE_URL_SYNC, connect_args=sync_connect_args)
SyncSessionLocal = sessionmaker(bind=sync_engine)


async def get_db() -> AsyncSession:
    async with AsyncSessionLocal() as session:
        try:
            yield session
            await session.commit()
        except Exception:
            await session.rollback()
            raise
        finally:
            await session.close()


def get_sync_db():
    db = SyncSessionLocal()
    try:
        yield db
    finally:
        db.close()


async def create_tables():
    async with async_engine.begin() as conn:
        await conn.run_sync(Base.metadata.create_all)
