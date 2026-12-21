"""Supabase Authentication workflows."""

from __future__ import annotations

from typing import Any

import httpx

from app.core.config import get_settings, require_supabase
from app.core.database import insert_row, one, supabase_client, table, update_row
from app.core.errors import AppError, ConflictError, UnauthorizedError
from app.core.security import decode_access_token
from app.models.enums import ROLE_CUSTOMER
from app.schemas.auth import LoginRequest, ProfileUpdate, RegisterRequest


def _auth_message(exc: Exception) -> str:
    message = getattr(exc, "msg", None) or str(exc)
    lowered = str(message).lower()
    if "already registered" in lowered or "already exists" in lowered:
        return "An account with this email already exists."
    if "invalid login" in lowered or "invalid credentials" in lowered:
        return "Invalid email or password."
    if "email not confirmed" in lowered:
        return "Please confirm your email address before signing in."
    if "rate" in lowered and "limit" in lowered:
        return "Too many attempts. Please try again later."
    return "Authentication service rejected the request."


def register(payload: RegisterRequest) -> dict[str, Any]:
    require_supabase()
    client = supabase_client()
    email = str(payload.email).strip().lower()

    try:
        result = client.auth.sign_up(
            {
                "email": email,
                "password": payload.password,
                "options": {
                    "data": {
                        "full_name": payload.full_name,
                        "phone": payload.phone,
                    }
                },
            }
        )
    except Exception as exc:
        raise ConflictError(_auth_message(exc), code="registration_failed") from exc

    user = getattr(result, "user", None)
    if user is None:
        raise AppError("Registration could not be completed.", status_code=400)
    user_id = getattr(user, "id", None)
    if not user_id:
        raise AppError("Registration returned an invalid user.", status_code=400)

    profile = {
        "id": user_id,
        "full_name": payload.full_name,
        "email": email,
        "phone": payload.phone,
        "role": ROLE_CUSTOMER,
    }
    existing = one(table("profiles").select("id, role").eq("id", user_id).execute())
    if existing:
        # Never overwrite a role assigned by staff.
        profile.pop("role", None)
        saved = update_row("profiles", profile, key="id", value=user_id)
    else:
        saved = insert_row("profiles", profile)

    session = getattr(result, "session", None)
    return {
        "user_id": user_id,
        "email": email,
        "profile": saved,
        "requires_email_confirmation": session is None,
        "access_token": getattr(session, "access_token", None) if session else None,
        "refresh_token": getattr(session, "refresh_token", None) if session else None,
    }


def login(payload: LoginRequest) -> dict[str, Any]:
    client = supabase_client()
    try:
        result = client.auth.sign_in_with_password(
            {"email": str(payload.email).strip().lower(), "password": payload.password}
        )
    except Exception as exc:
        raise UnauthorizedError(_auth_message(exc)) from exc

    session = getattr(result, "session", None)
    user = getattr(result, "user", None)
    if session is None or user is None:
        raise UnauthorizedError("Invalid email or password.")

    profile = one(table("profiles").select("*").eq("id", user.id).execute())
    if not profile:
        raise UnauthorizedError("No customer profile is associated with this account.")
    return {
        "access_token": session.access_token,
        "refresh_token": session.refresh_token,
        "token_type": "Bearer",
        "expires_in": getattr(session, "expires_in", 3600),
        "user": {
            "id": user.id,
            "email": profile.get("email") or user.email,
            "name": profile.get("full_name"),
            "phone": profile.get("phone"),
            "role": profile.get("role", ROLE_CUSTOMER),
        },
        "profile": profile,
    }


def logout(access_token: str) -> None:
    """Revoke the Supabase session when possible; the client always clears state."""
    settings = get_settings()
    if not settings.supabase_url or not settings.supabase_anon_key:
        return
    try:
        httpx.post(
            f"{settings.supabase_url.rstrip('/')}/auth/v1/logout",
            headers={
                "Authorization": f"Bearer {access_token}",
                "apikey": settings.supabase_anon_key,
            },
            timeout=10.0,
        )
    except httpx.HTTPError:
        # Stateless JWTs remain expired at exp even if revocation is unavailable.
        return


def forgot_password(email: str) -> None:
    client = supabase_client()
    try:
        client.auth.reset_password_for_email(str(email).strip().lower())
    except Exception:
        # Do not disclose whether the address exists.
        return


def reset_password(access_token: str, new_password: str) -> None:
    claims = decode_access_token(access_token)
    user_id = str(claims["sub"])
    client = supabase_client()
    try:
        client.auth.admin.update_user_by_id(user_id, {"password": new_password})
    except Exception as exc:
        raise AppError("The password could not be reset. Request a new link.", status_code=400) from exc


def update_profile(user_id: str, payload: ProfileUpdate) -> dict[str, Any]:
    changes = payload.model_dump(exclude_none=True)
    if not changes:
        raise AppError("No profile fields were supplied.", status_code=400)
    allowed = {"full_name", "phone"}
    changes = {key: value for key, value in changes.items() if key in allowed}
    return update_row("profiles", changes, key="id", value=user_id)


def get_profile(user_id: str) -> dict[str, Any]:
    profile = one(table("profiles").select("*").eq("id", user_id).execute())
    if not profile:
        raise AppError("Profile not found.", status_code=404)
    return profile
