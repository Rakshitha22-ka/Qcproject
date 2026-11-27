from __future__ import annotations

import secrets
import uuid
from datetime import datetime, timedelta, timezone
from typing import Literal, Optional

from fastapi import APIRouter, Depends, HTTPException, status
from pydantic import BaseModel, Field

from app.core.config import settings
from app.core.security import (
    create_access_token,
    get_current_user,
    hash_password,
    verify_password,
)
from app.db.database import db_session, row_to_dict, utc_now_iso
from app.services.personalization import recalculate_user_mastery_and_recommendations

router = APIRouter(prefix="/auth", tags=["Authentication"])


class RegisterRequest(BaseModel):
    email: str = Field(..., min_length=5, max_length=254)
    password: str = Field(..., min_length=6, max_length=128)
    full_name: str = Field(..., min_length=1, max_length=120)
    skill_level: Literal["beginner", "intermediate", "advanced"] = "beginner"
    learning_goal: str = Field(default="", max_length=300)


class LoginRequest(BaseModel):
    email: str = Field(..., min_length=5, max_length=254)
    password: str = Field(..., min_length=1, max_length=128)


class ForgotPasswordRequest(BaseModel):
    email: str = Field(..., min_length=5, max_length=254)


class ResetPasswordRequest(BaseModel):
    email: str = Field(..., min_length=5, max_length=254)
    token: str = Field(..., min_length=6, max_length=128)
    new_password: str = Field(..., min_length=6, max_length=128)


class ProfileUpdateRequest(BaseModel):
    full_name: Optional[str] = Field(default=None, min_length=1, max_length=120)
    skill_level: Optional[Literal["beginner", "intermediate", "advanced"]] = None
    learning_goal: Optional[str] = Field(default=None, max_length=300)
    preferred_tutor_mode: Optional[Literal["beginner", "intermediate", "advanced", "mathematical", "examples"]] = None


def _public_profile(row: dict) -> dict:
    return {
        "id": row["id"],
        "email": row["email"],
        "full_name": row["full_name"],
        "avatar_url": row.get("avatar_url"),
        "skill_level": row["skill_level"],
        "learning_goal": row["learning_goal"],
        "preferred_tutor_mode": row["preferred_tutor_mode"],
        "created_at": row["created_at"],
        "updated_at": row["updated_at"],
        "auth_mode": settings.database_mode,
    }


@router.post("/register", status_code=status.HTTP_201_CREATED)
def register(payload: RegisterRequest):
    email_norm = payload.email.strip().lower()
    if "@" not in email_norm or "." not in email_norm.split("@")[-1]:
        raise HTTPException(status_code=422, detail="Please enter a valid email address.")

    now = utc_now_iso()
    user_id = str(uuid.uuid4())
    pw_hash = hash_password(payload.password)

    with db_session() as conn:
        existing = conn.execute("SELECT id FROM profiles WHERE LOWER(email) = ?", (email_norm,)).fetchone()
        if existing:
            raise HTTPException(status_code=409, detail="An account with this email already exists.")

        conn.execute(
            """
            INSERT INTO profiles (
                id, email, password_hash, full_name, skill_level, learning_goal,
                preferred_tutor_mode, created_at, updated_at
            ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
            """,
            (
                user_id,
                email_norm,
                pw_hash,
                payload.full_name.strip(),
                payload.skill_level,
                payload.learning_goal.strip(),
                "beginner" if payload.skill_level == "beginner" else "intermediate",
                now,
                now,
            ),
        )
        profile = row_to_dict(conn.execute("SELECT * FROM profiles WHERE id = ?", (user_id,)).fetchone())

    recalculate_user_mastery_and_recommendations(user_id)
    token = create_access_token(user_id, email_norm)
    return {"access_token": token, "token_type": "bearer", "user": _public_profile(profile)}


@router.post("/login")
def login(payload: LoginRequest):
    email_norm = payload.email.strip().lower()
    with db_session() as conn:
        row = conn.execute("SELECT * FROM profiles WHERE LOWER(email) = ?", (email_norm,)).fetchone()
        user = row_to_dict(row)

    if not user or not verify_password(payload.password, user.get("password_hash", "")):
        raise HTTPException(status_code=401, detail="Invalid email or password.")

    token = create_access_token(user["id"], user["email"])
    return {"access_token": token, "token_type": "bearer", "user": _public_profile(user)}


@router.post("/logout")
def logout(user: dict = Depends(get_current_user)):
    jti = user.get("_token_jti")
    if jti:
        with db_session() as conn:
            conn.execute(
                "INSERT OR IGNORE INTO revoked_tokens (jti, revoked_at) VALUES (?, ?)",
                (jti, utc_now_iso()),
            )
    return {"message": "Signed out successfully."}


@router.post("/forgot-password")
def forgot_password(payload: ForgotPasswordRequest):
    email_norm = payload.email.strip().lower()
    with db_session() as conn:
        row = conn.execute("SELECT id FROM profiles WHERE LOWER(email) = ?", (email_norm,)).fetchone()
        if not row:
            return {
                "message": "If an account exists for that email, password reset instructions have been issued.",
                "local_dev_mode": not settings.is_supabase_configured,
            }
        token = secrets.token_urlsafe(18)
        expires = (datetime.now(timezone.utc) + timedelta(minutes=30)).isoformat()
        conn.execute(
            "UPDATE profiles SET reset_token = ?, reset_token_expires_at = ?, updated_at = ? WHERE id = ?",
            (token, expires, utc_now_iso(), row["id"]),
        )
    resp = {
        "message": "Password reset token generated.",
        "local_dev_mode": not settings.is_supabase_configured,
    }
    if not settings.is_supabase_configured:
        resp["dev_reset_token"] = token
    return resp


@router.post("/reset-password")
def reset_password(payload: ResetPasswordRequest):
    email_norm = payload.email.strip().lower()
    with db_session() as conn:
        row = conn.execute("SELECT * FROM profiles WHERE LOWER(email) = ?", (email_norm,)).fetchone()
        user = row_to_dict(row)
        if not user or not user.get("reset_token") or user["reset_token"] != payload.token.strip():
            raise HTTPException(status_code=400, detail="Invalid password reset token.")
        exp_raw = user.get("reset_token_expires_at")
        if exp_raw and datetime.fromisoformat(exp_raw) < datetime.now(timezone.utc):
            raise HTTPException(status_code=400, detail="Password reset token has expired.")

        conn.execute(
            "UPDATE profiles SET password_hash = ?, reset_token = NULL, reset_token_expires_at = NULL, updated_at = ? WHERE id = ?",
            (hash_password(payload.new_password), utc_now_iso(), user["id"]),
        )
    return {"message": "Password updated successfully. You may now sign in with your new password."}


@router.get("/me")
def get_me(user: dict = Depends(get_current_user)):
    return {"user": _public_profile(user)}


@router.patch("/me")
def update_me(payload: ProfileUpdateRequest, user: dict = Depends(get_current_user)):
    updates = {}
    if payload.full_name is not None:
        updates["full_name"] = payload.full_name.strip()
    if payload.skill_level is not None:
        updates["skill_level"] = payload.skill_level
    if payload.learning_goal is not None:
        updates["learning_goal"] = payload.learning_goal.strip()
    if payload.preferred_tutor_mode is not None:
        updates["preferred_tutor_mode"] = payload.preferred_tutor_mode

    if updates:
        updates["updated_at"] = utc_now_iso()
        set_clause = ", ".join(f"{k} = ?" for k in updates.keys())
        values = list(updates.values()) + [user["id"]]
        with db_session() as conn:
            conn.execute(f"UPDATE profiles SET {set_clause} WHERE id = ?", values)
            updated = row_to_dict(conn.execute("SELECT * FROM profiles WHERE id = ?", (user["id"],)).fetchone())
    else:
        updated = user

    return {"user": _public_profile(updated)}
