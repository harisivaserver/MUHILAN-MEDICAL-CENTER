"""JWT verification and token claims handling.

Supabase Auth access tokens are HS256 JWTs signed with the project JWT secret.
They are verified locally when JWT_SECRET is configured. When it is not, the
token is validated against Supabase Auth's ``/auth/v1/user`` endpoint as a safe
fallback (never by trusting client-supplied claims).
"""

from __future__ import annotations

import hmac
from typing import Any

import httpx
import jwt
from jwt import PyJWTError

from .config import Settings, get_settings
from .errors import AppError, UnauthorizedError


def _verify_with_auth_server(token: str, settings: Settings) -> dict[str, Any]:
    if not settings.supabase_url or not settings.supabase_anon_key:
        raise AppError(
            "JWT_SECRET is not configured and Supabase Auth is unavailable.",
            status_code=503,
            code="configuration_error",
        )
    try:
        response = httpx.get(
            f"{settings.supabase_url.rstrip('/')}/auth/v1/user",
            headers={
                "Authorization": f"Bearer {token}",
                "apikey": settings.supabase_anon_key,
            },
            timeout=10.0,
        )
    except httpx.HTTPError as exc:
        raise UnauthorizedError("Unable to validate the access token.") from exc
    if response.status_code != 200:
        raise UnauthorizedError("The access token is invalid or has expired.")
    user = response.json()
    return {
        "sub": user.get("id"),
        "email": user.get("email"),
        "app_metadata": user.get("app_metadata") or {},
        "user_metadata": user.get("user_metadata") or {},
    }


def decode_access_token(token: str, settings: Settings | None = None) -> dict[str, Any]:
    """Return verified claims for a Supabase access token, or raise 401."""
    settings = settings or get_settings()
    if not token or not isinstance(token, str):
        raise UnauthorizedError("A bearer access token is required.")

    if not settings.jwt_secret:
        claims = _verify_with_auth_server(token, settings)
    else:
        try:
            claims = jwt.decode(
                token,
                settings.jwt_secret,
                algorithms=["HS256"],
                options={"verify_aud": False, "verify_exp": True},
            )
            audience = claims.get("aud")
            if audience not in (None, "authenticated", ["authenticated"]):
                raise UnauthorizedError("Invalid token audience.")
        except jwt.ExpiredSignatureError as exc:
            raise UnauthorizedError("The access token has expired.") from exc
        except (PyJWTError, ValueError) as exc:
            raise UnauthorizedError("The access token is invalid.") from exc

    subject = claims.get("sub")
    if not subject:
        raise UnauthorizedError("The access token does not identify a user.")
    return claims


def bearer_token(authorization: str | None) -> str:
    if not authorization:
        raise UnauthorizedError("Authentication is required.")
    parts = authorization.split(maxsplit=1)
    if len(parts) != 2 or parts[0].lower() != "bearer" or not parts[1].strip():
        raise UnauthorizedError("Use the Authorization: Bearer <token> header.")
    return parts[1].strip()


def secure_compare(expected: str, received: str) -> bool:
    """Constant-time comparison used for webhook/HMAC validation."""
    return hmac.compare_digest(expected.encode("utf-8"), received.encode("utf-8"))


def create_development_token(
    user_id: str, secret: str, *, role: str = "authenticated", email: str = ""
) -> str:
    """Create a signed token for automated tests (never used by the API)."""
    return jwt.encode(
        {
            "sub": user_id,
            "aud": "authenticated",
            "role": role,
            "email": email,
            "app_metadata": {"role": role},
        },
        secret,
        algorithm="HS256",
    )
