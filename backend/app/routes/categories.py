"""Public category endpoints."""

from __future__ import annotations

from fastapi import APIRouter

from app.core.responses import ok
from app.services import product_service

router = APIRouter(prefix="/categories", tags=["Categories"])


@router.get("", summary="List active categories")
def list_categories():
    return ok(product_service.list_categories(), "Categories retrieved.")


@router.get("/{category_id}/products", summary="List products in a category")
def category_products(category_id: str, page: int = 1, page_size: int = 24):
    return ok(product_service.products_for_category(category_id, page=page, page_size=page_size), "Products retrieved.")


@router.get("/{category_id}", summary="Get a category")
def get_category(category_id: str):
    return ok(product_service.get_category(category_id), "Category retrieved.")
