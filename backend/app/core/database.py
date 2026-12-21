"""Supabase SDK and PostgreSQL transaction access.

Read/write document operations use the Supabase Python SDK with the server-side
service role key. Order creation uses a real PostgreSQL transaction so stock
updates, order rows and idempotency keys commit atomically.
"""

from __future__ import annotations

from contextlib import contextmanager
from functools import lru_cache
from typing import Any, Iterator

import psycopg2
from psycopg2.extras import RealDictCursor
from supabase import Client, create_client

from .config import get_settings, require_db_url, require_supabase
from .errors import ConfigurationError, DatabaseError


@lru_cache(maxsize=1)
def supabase_client() -> Client:
    settings = require_supabase()
    try:
        return create_client(settings.supabase_url, settings.supabase_service_role_key)
    except ConfigurationError:
        raise
    except Exception as exc:  # pragma: no cover - configuration dependent
        raise DatabaseError(f"Unable to initialise Supabase client: {exc}") from exc


def table(name: str):
    """Return a Supabase table query builder (service role, server-side only)."""
    return supabase_client().table(name)


def rows(response: Any) -> list[dict[str, Any]]:
    """Normalise supabase-py responses across SDK versions."""
    data = getattr(response, "data", response)
    if data is None:
        return []
    if isinstance(data, dict):
        return [data]
    return list(data)


def one(response: Any) -> dict[str, Any] | None:
    found = rows(response)
    return found[0] if found else None


def insert_row(name: str, payload: dict[str, Any]) -> dict[str, Any]:
    result = one(table(name).insert(payload).execute())
    if result is None:
        raise DatabaseError(f"Insert into {name} returned no row.")
    return result


def update_row(name: str, payload: dict[str, Any], *, key: str, value: Any) -> dict[str, Any]:
    result = one(table(name).update(payload).eq(key, value).execute())
    if result is None:
        raise DatabaseError(f"Update of {name} returned no row.")
    return result


@contextmanager
def transaction() -> Iterator[Any]:
    """Yield a psycopg2 cursor inside a committed/rolled-back transaction."""
    settings = require_db_url()
    connection = None
    try:
        connection = psycopg2.connect(
            settings.supabase_db_url,
            connect_timeout=10,
            application_name="mmc-backend",
        )
        with connection:
            with connection.cursor(cursor_factory=RealDictCursor) as cursor:
                yield cursor
    except DatabaseError:
        if connection:
            connection.rollback()
        raise
    except psycopg2.Error as exc:
        if connection:
            connection.rollback()
        raise DatabaseError(f"Database operation failed: {exc}") from exc
    finally:
        if connection:
            connection.close()


def healthcheck() -> dict[str, str]:
    """Report connectivity without leaking credentials."""
    settings = get_settings()
    result: dict[str, str] = {
        "supabase_configured": "yes" if settings.supabase_url and settings.supabase_service_role_key else "no",
        "database_configured": "yes" if settings.supabase_db_url else "no",
    }
    if settings.supabase_db_url:
        try:
            with transaction() as cursor:
                cursor.execute("SELECT 1 AS ok")
                result["database"] = "connected" if cursor.fetchone() else "error"
        except DatabaseError:
            result["database"] = "unavailable"
    return result
