"""Authenticated customer profile endpoints."""

from __future__ import annotations

from fastapi import APIRouter, Depends

from app.core.deps import CurrentUser, current_user
from app.core.responses import ok
from app.schemas.auth import ProfileUpdate
from app.services import auth_service

router = APIRouter(prefix="/users", tags=["Users"])


@router.get("/profile", summary="Get the customer's profile")
def profile(user: CurrentUser = Depends(current_user)):
    return ok(
        {
            "id": user.id,
            "email": user.email,
            "role": user.role,
            "full_name": user.profile.get("full_name"),
            "phone": user.profile.get("phone"),
            "created_at": user.profile.get("created_at"),
        },
        "Profile retrieved.",
    )


@router.put("/profile", summary="Update the customer's own profile (role cannot be changed)")
def update_profile(payload: ProfileUpdate, user: CurrentUser = Depends(current_user)):
    return ok(auth_service.update_profile(user.id, payload), "Profile updated successfully.")
