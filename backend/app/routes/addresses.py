"""Authenticated address book endpoints."""

from __future__ import annotations

from fastapi import APIRouter, Depends

from app.core.deps import CurrentUser, current_user
from app.core.database import rows, table, update_row
from app.core.errors import not_found
from app.core.responses import created, ok
from app.schemas.address import AddressCreate, AddressUpdate

router = APIRouter(prefix="/addresses", tags=["Addresses"])


@router.get("", summary="List the customer's saved addresses")
def list_addresses(user: CurrentUser = Depends(current_user)):
    result = table("addresses").select("*").eq("user_id", user.id).order("created_at", desc=True).execute()
    return ok(rows(result), "Addresses retrieved.")


@router.post("", summary="Add a delivery address")
def add_address(payload: AddressCreate, user: CurrentUser = Depends(current_user)):
    data = payload.model_dump()
    data["user_id"] = user.id
    if data.get("is_default"):
        table("addresses").update({"is_default": False}).eq("user_id", user.id).execute()
    return created(table("addresses").insert(data).execute().data[0], "Address saved.")


@router.put("/{address_id}", summary="Update one of the customer's addresses")
def edit_address(address_id: str, payload: AddressUpdate, user: CurrentUser = Depends(current_user)):
    existing = table("addresses").select("id").eq("id", address_id).eq("user_id", user.id).limit(1).execute().data
    if not existing:
        raise not_found("Address")
    data = payload.model_dump(exclude_none=True)
    if data.get("is_default"):
        table("addresses").update({"is_default": False}).eq("user_id", user.id).execute()
    return ok(update_row("addresses", data, key="id", value=address_id), "Address updated.")


@router.delete("/{address_id}", summary="Delete one of the customer's addresses")
def delete_address(address_id: str, user: CurrentUser = Depends(current_user)):
    existing = table("addresses").select("id").eq("id", address_id).eq("user_id", user.id).limit(1).execute().data
    if not existing:
        raise not_found("Address")
    table("addresses").delete().eq("id", address_id).execute()
    return ok({"addressId": address_id}, "Address deleted.")
