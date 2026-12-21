"""FastAPI dependencies: authenticated caller and role-based access control."""

from __future__ import annotations

from dataclasses import dataclass
from typing import Any, Callable

from fastapi import Depends, Header

from .database import one, table
from .errors import forbidden, unauthorized
from .security import bearer_token, decode_access_token
from app.models import enums as roles


@dataclass(frozen=True)
class CurrentUser:
    id: str
    email: str
    role: str
    token: str
    profile: dict[str, Any]
    claims: dict[str, Any]

    @property
    def is_staff(self) -> bool:
        return self.role in roles.STAFF_ROLES

    @property
    def is_admin(self) -> bool:
        return self.role == roles.ROLE_ADMIN


def current_user(authorization: str | None = Header(default=None)) -> CurrentUser:
    token = bearer_token(authorization)
    claims = decode_access_token(token)
    user_id = str(claims["sub"])

    profile = one(table("profiles").select("*").eq("id", user_id).execute())
    if not profile:
        raise unauthorized("No profile is associated with this account.")

    # The database profile is authoritative; client/app-metadata roles are never
    # accepted as a source of privilege.
    role = str(profile.get("role") or roles.ROLE_CUSTOMER)
    return CurrentUser(
        id=user_id,
        email=str(profile.get("email") or claims.get("email") or ""),
        role=role,
        token=token,
        profile=profile,
        claims=claims,
    )


def require_roles(*allowed_roles: str) -> Callable[..., CurrentUser]:
    """Dependency factory enforcing a whitelist of profile roles."""

    def dependency(user: CurrentUser = Depends(current_user)) -> CurrentUser:
        if user.role not in allowed_roles:
            raise forbidden("Your account role does not permit this action.")
        return user

    return dependency


require_customer = require_roles(roles.ROLE_CUSTOMER)
require_staff = require_roles(*roles.STAFF_ROLES)
require_admin = require_roles(roles.ROLE_ADMIN)


def require_customer_or_staff(user: CurrentUser = Depends(current_user)) -> CurrentUser:
    if user.role not in roles.USER_ROLES:
        raise forbidden("Your account role does not permit this action.")
    return user
