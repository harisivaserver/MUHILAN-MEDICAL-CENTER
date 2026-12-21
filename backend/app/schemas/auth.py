"""Authentication and profile schemas."""

from __future__ import annotations

from typing import Literal

from pydantic import BaseModel, ConfigDict, EmailStr, Field, field_validator


class StrictModel(BaseModel):
    model_config = ConfigDict(extra="forbid")


class RegisterRequest(StrictModel):
    full_name: str = Field(min_length=2, max_length=120)
    email: EmailStr
    phone: str = Field(min_length=8, max_length=20)
    password: str = Field(min_length=6, max_length=128)

    @field_validator("full_name", "phone")
    @classmethod
    def stripped(cls, value: str) -> str:
        value = value.strip()
        if not value:
            raise ValueError("This field is required.")
        return value


class LoginRequest(StrictModel):
    email: EmailStr
    password: str = Field(min_length=1, max_length=128)


class ForgotPasswordRequest(StrictModel):
    email: EmailStr


class ResetPasswordRequest(StrictModel):
    access_token: str = Field(min_length=20)
    new_password: str = Field(min_length=6, max_length=128)


class ProfileUpdate(StrictModel):
    full_name: str | None = Field(default=None, min_length=2, max_length=120)
    phone: str | None = Field(default=None, min_length=8, max_length=20)

    # ``role`` is deliberately absent: customers cannot change their role.
    # Any client-supplied role is rejected by extra="forbid".
    model_config = ConfigDict(extra="forbid")


class RoleUpdate(StrictModel):
    role: Literal["customer", "admin", "pharmacist"]
