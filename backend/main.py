"""
DataNest FastAPI Application Entry Point
"""
import traceback
from contextlib import asynccontextmanager
from fastapi import FastAPI, Request
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse

from .database import create_tables
from .storage import ensure_buckets_exist
from .routers import public, purchases, seller, admin, auth
from .config import get_settings

settings = get_settings()


@asynccontextmanager
async def lifespan(app: FastAPI):
    # Startup
    await create_tables()
    try:
        ensure_buckets_exist()
    except Exception:
        pass  # MinIO may not be ready in dev
    yield
    # Shutdown


app = FastAPI(
    title="DataNest API",
    description="Academic Data Marketplace — powered by ResearchForm",
    version="1.0.0",
    lifespan=lifespan,
)

# ─── CORS ─────────────────────────────────────────────────────────────────────
app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        settings.FRONTEND_URL,
        settings.PORTAL_URL,
        "http://localhost:3000",
        "http://127.0.0.1:3000",
    ],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# ─── Dev error handler — shows full traceback in responses ─────────────────────
@app.exception_handler(Exception)
async def global_exception_handler(request: Request, exc: Exception):
    tb = traceback.format_exc()
    return JSONResponse(
        status_code=500,
        content={
            "detail": str(exc),
            "type": type(exc).__name__,
            "traceback": tb if settings.DEBUG else "Enable DEBUG for details",
        },
    )

# ─── Routers ──────────────────────────────────────────────────────────────────
app.include_router(auth.router)
app.include_router(public.router)
app.include_router(purchases.router)
app.include_router(seller.router)
app.include_router(admin.router)


@app.get("/health")
async def health():
    return {"status": "ok", "service": "DataNest API"}


@app.get("/")
async def root():
    return {
        "service": "DataNest",
        "tagline": "Academic Data Marketplace",
        "docs": "/docs",
    }
