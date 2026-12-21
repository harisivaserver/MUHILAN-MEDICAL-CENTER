"""Customer authentication endpoints."""

from __future__ import annotations

from fastapi import APIRouter, Depends, Response

from app.core.deps import CurrentUser, current_user
from app.core.responses import ok
from app.schemas.auth import (
    ForgotPasswordRequest,
    LoginRequest,
    RegisterRequest,
    ResetPasswordRequest,
)
from app.services import auth_service

router = APIRouter(prefix="/auth", tags=["Authentication"])


@router.post("/register", summary="Register a customer with Supabase Auth")
def register(payload: RegisterRequest, response: Response):
    result = auth_service.register(payload)
    response.status_code = 201
    return ok(
        result,
        "Account created. Please confirm your email if confirmation is enabled.",
        201,
    )


@router.post("/login", summary="Sign in and receive a Supabase access token")
def login(payload: LoginRequest):
    return ok(auth_service.login(payload), "Signed in successfully.")


@router.post("/logout", summary="Revoke the current Supabase session")
def logout(user: CurrentUser = Depends(current_user)):
    auth_service.logout(user.token)
    return ok({"loggedOut": True}, "Signed out successfully.")


@router.post("/forgot-password", summary="Request a Supabase password reset email")
def forgot_password(payload: ForgotPasswordRequest):
    auth_service.forgot_password(payload.email)
    return ok({"emailSent": True}, "If the address is registered, a reset link has been sent.")


@router.post("/reset-password", summary="Set a new password using a recovery token")
def reset_password(payload: ResetPasswordRequest):
    auth_service.reset_password(payload.access_token, payload.new_password)
    return ok({"passwordUpdated": True}, "Password updated successfully.")


@router.get("/me", summary="Get the authenticated user's profile")
def me(user: CurrentUser = Depends(current_user)):
    return ok(
        {"id": user.id, "email": user.email, "role": user.role, "profile": user.profile},
        "Profile retrieved.",
    )
