"""Helpers producing the standard MMC JSON envelope."""

from __future__ import annotations

from typing import Any

from fastapi.responses import JSONResponse


def envelope(data: Any = None, message: str = "Success") -> dict[str, Any]:
    return {"success": True, "message": message, "data": data}


def ok(data: Any = None, message: str = "Success", status_code: int = 200) -> JSONResponse:
    return JSONResponse(status_code=status_code, content=envelope(data, message))


def created(data: Any = None, message: str = "Created successfully") -> JSONResponse:
    return ok(data, message, status_code=201)
