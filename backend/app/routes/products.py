"""Public catalogue endpoints."""

from __future__ import annotations

from typing import Annotated

from fastapi import APIRouter, Query

from app.core.responses import ok
from app.services import product_service

router = APIRouter(prefix="/products", tags=["Products"])


@router.get("", summary="List active products with search, filters, sorting and pagination")
def list_products(
    q: Annotated[str | None, Query(description="Search name, generic, brand, category or condition")] = None,
    category: Annotated[str | None, Query(description="Category slug or id")] = None,
    brand: str | None = None,
    dosage_form: str | None = None,
    shop_type: str | None = None,
    condition: str | None = None,
    rx_status: Annotated[str | None, Query(pattern="^(OTC|RX|RESTRICTED)$")] = None,
    availability: str | None = None,
    min_price: Annotated[float | None, Query(ge=0)] = None,
    max_price: Annotated[float | None, Query(ge=0)] = None,
    featured: bool | None = None,
    sort: Annotated[str, Query(pattern="^(popularity|price-asc|price-desc|name-asc|newest)$")] = "popularity",
    page: Annotated[int, Query(ge=1)] = 1,
    page_size: Annotated[int, Query(ge=1, le=100)] = 24,
):
    result = product_service.list_products(
        search=q,
        category=category,
        brand=brand,
        dosage_form=dosage_form,
        shop_type=shop_type,
        condition=condition,
        rx_status=rx_status,
        availability=availability,
        min_price=min_price,
        max_price=max_price,
        featured=featured,
        sort=sort,
        page=page,
        page_size=page_size,
    )
    return ok(result, "Products retrieved.")


@router.get("/search", summary="Search products by keyword")
def search(q: Annotated[str, Query(min_length=1, max_length=120)], page: int = 1, page_size: int = 24):
    return ok(product_service.list_products(search=q, page=page, page_size=page_size), "Search results retrieved.")


@router.get("/featured", summary="Featured products for the home page")
def featured(limit: Annotated[int, Query(ge=1, le=50)] = 12):
    return ok(product_service.featured_products(limit), "Featured products retrieved.")


@router.get("/filters", summary="Available filter values derived from the database")
def filters():
    return ok(product_service.filter_options(), "Filter options retrieved.")


@router.get("/slug/{slug}", summary="Get a product by its stable slug")
def by_slug(slug: str):
    return ok(product_service.get_product(slug), "Product retrieved.")


@router.get("/{product_id}", summary="Get a product by id or slug")
def by_id(product_id: str):
    return ok(product_service.get_product(product_id), "Product retrieved.")


@router.get("/{product_id}/details", summary="Get verified product details")
def details(product_id: str):
    return ok(product_service.get_details(product_id), "Product details retrieved.")
