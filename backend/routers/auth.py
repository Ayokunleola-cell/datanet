"""Auth endpoints — register, login, profile"""
from fastapi import APIRouter, Depends, HTTPException
from fastapi.security import OAuth2PasswordRequestForm
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select
from pydantic import BaseModel, EmailStr
from typing import Optional
from ..database import get_db
from ..models import User
from ..schemas import UserRegister, TokenResponse, UserOut
from ..auth import verify_password, hash_password, create_access_token, require_user
import uuid, re

router = APIRouter(prefix="/api/auth", tags=["auth"])


def _gen_username(full_name: str) -> str:
    base = re.sub(r"[^a-z0-9]", "", full_name.lower().replace(" ", ""))[:15]
    return f"{base}{uuid.uuid4().hex[:4]}"


@router.post("/register", response_model=TokenResponse, status_code=201)
async def register(body: UserRegister, db: AsyncSession = Depends(get_db)):
    result = await db.execute(select(User).where(User.email == body.email))
    if result.scalar_one_or_none():
        raise HTTPException(400, "Email already registered")

    user = User(
        email=body.email,
        full_name=body.full_name,
        hashed_password=hash_password(body.password),
        institution=body.institution,
        role=body.role,
        username=_gen_username(body.full_name),
    )
    db.add(user)
    await db.commit()
    await db.refresh(user)

    token = create_access_token({"sub": str(user.id)})
    return TokenResponse(access_token=token, user_id=str(user.id),
                         full_name=user.full_name, role=user.role)


@router.post("/token", response_model=TokenResponse)
async def login(form: OAuth2PasswordRequestForm = Depends(), db: AsyncSession = Depends(get_db)):
    result = await db.execute(select(User).where(User.email == form.username))
    user = result.scalar_one_or_none()
    if not user or not verify_password(form.password, user.hashed_password or ""):
        raise HTTPException(401, "Incorrect email or password")

    token = create_access_token({"sub": str(user.id)})
    return TokenResponse(access_token=token, user_id=str(user.id),
                         full_name=user.full_name, role=user.role)


@router.get("/me", response_model=UserOut)
async def me(current_user: User = Depends(require_user)):
    return current_user


# ── Profile update ────────────────────────────────────────────────────────────
class ProfileUpdate(BaseModel):
    full_name: Optional[str] = None
    institution: Optional[str] = None
    bio: Optional[str] = None
    username: Optional[str] = None


@router.patch("/me", response_model=UserOut)
async def update_profile(
    body: ProfileUpdate,
    current_user: User = Depends(require_user),
    db: AsyncSession = Depends(get_db),
):
    # Check username uniqueness if changing
    if body.username and body.username != current_user.username:
        existing = await db.execute(select(User).where(User.username == body.username))
        if existing.scalar_one_or_none():
            raise HTTPException(400, "Username already taken")

    if body.full_name is not None:
        current_user.full_name = body.full_name
    if body.institution is not None:
        current_user.institution = body.institution
    if body.bio is not None:
        current_user.bio = body.bio
    if body.username is not None:
        current_user.username = body.username

    await db.commit()
    await db.refresh(current_user)
    return current_user


# ── Password change ───────────────────────────────────────────────────────────
class PasswordChange(BaseModel):
    current_password: str
    new_password: str


@router.post("/me/change-password")
async def change_password(
    body: PasswordChange,
    current_user: User = Depends(require_user),
    db: AsyncSession = Depends(get_db),
):
    if not verify_password(body.current_password, current_user.hashed_password or ""):
        raise HTTPException(400, "Current password is incorrect")
    if len(body.new_password) < 8:
        raise HTTPException(400, "New password must be at least 8 characters")
    current_user.hashed_password = hash_password(body.new_password)
    await db.commit()
    return {"ok": True, "message": "Password updated successfully"}
