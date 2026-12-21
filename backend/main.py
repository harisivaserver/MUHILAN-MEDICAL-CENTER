"""MUHILAN MEDICAL CENTER — FastAPI application entrypoint."""

from __future__ import annotations

import logging
from pathlib import Path

from fastapi import FastAPI, Request
from fastapi.exceptions import RequestValidationError
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse
from starlette.exceptions import HTTPException as StarletteHTTPException

from app import __version__
from app.core.config import get_settings
from app.core.database import healthcheck
from app.core.errors import AppError
from app.routes import (
    addresses,
    admin,
    auth,
    cart,
    categories,
    orders,
    payments,
    prescriptions,
    products,
    users,
    wishlist,
)

logger = logging.getLogger("mmc")
logging.basicConfig(level=logging.INFO, format="%(asctime)s %(levelname)s %(name)s %(message)s")

settings = get_settings()

app = FastAPI(
    title=settings.app_name,
    description=(
        "Secure REST API for the MUHILAN MEDICAL CENTER pharmacy storefront. "
        "Supabase Auth supplies bearer tokens; roles are read from the profiles table. "
        "All responses use { success, message, data } envelopes."
    ),
    version=__version__,
    docs_url="/docs",
    redoc_url="/redoc",
    openapi_url="/openapi.json",
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.cors_origins,
    allow_credentials=True,
    allow_methods=["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"],
    allow_headers=["Authorization", "Content-Type", "X-Idempotency-Key", "X-Webhook-Signature"],
)


@app.exception_handler(AppError)
async def app_error_handler(_: Request, exc: AppError) -> JSONResponse:
    return JSONResponse(status_code=exc.status_code, content=exc.to_dict())


@app.exception_handler(RequestValidationError)
async def validation_error_handler(_: Request, exc: RequestValidationError) -> JSONResponse:
    return JSONResponse(
        status_code=422,
        content={
            "success": False,
            "message": "The request payload is invalid.",
            "code": "validation_error",
            "details": [
                {"location": list(error.get("loc", [])), "message": error.get("msg", "")}
                for error in exc.errors()
            ],
        },
    )


@app.exception_handler(StarletteHTTPException)
async def http_error_handler(_: Request, exc: StarletteHTTPException) -> JSONResponse:
    return JSONResponse(
        status_code=exc.status_code,
        content={
            "success": False,
            "message": str(exc.detail),
            "code": "http_error",
        },
    )


@app.exception_handler(Exception)
async def unexpected_error_handler(_: Request, exc: Exception) -> JSONResponse:
    logger.exception("Unhandled API error: %s", exc)
    return JSONResponse(
        status_code=500,
        content={
            "success": False,
            "message": "An internal server error occurred.",
            "code": "internal_error",
        },
    )


@app.get("/health", tags=["Health"], summary="Liveness and configuration probe")
def health() -> dict:
    return {"status": "ok", "version": __version__, **healthcheck()}


@app.get("/api/health", tags=["Health"], summary="Liveness probe under the API prefix")
def api_health() -> dict:
    return health()


for router in (
    auth.router,
    products.router,
    categories.router,
    cart.router,
    orders.router,
    prescriptions.router,
    payments.router,
    users.router,
    addresses.router,
    wishlist.router,
    admin.router,
):
    app.include_router(router, prefix="/api")


# Local development convenience: serve the untouched frontend from the same
# origin when it exists. Vercel serves these files statically instead.
_FRONTEND_DIR = Path(__file__).resolve().parent.parent / "muhilan-medical-center"
if _FRONTEND_DIR.is_dir():
    from fastapi.staticfiles import StaticFiles

    app.mount("/", StaticFiles(directory=str(_FRONTEND_DIR), html=True), name="frontend")
