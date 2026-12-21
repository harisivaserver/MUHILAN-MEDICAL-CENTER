"""Customer prescription endpoints."""

from __future__ import annotations

from typing import Annotated

from fastapi import APIRouter, Depends, File, Form, UploadFile

from app.core.deps import CurrentUser, current_user
from app.core.responses import created, ok
from app.core.errors import ValidationError
from app.services import prescription_service
from app.utils.files import validate_prescription_upload

router = APIRouter(prefix="/prescriptions", tags=["Prescriptions"])


@router.post("/upload", summary="Upload a prescription to private Supabase Storage")
async def upload_prescription(
    file: Annotated[UploadFile, File(alias="file", description="PDF, JPG, JPEG or PNG (max 5 MB)")],
    customer_name: Annotated[str, Form(alias="customerName", min_length=2, max_length=120)],
    contact_number: Annotated[str, Form(alias="contactNumber", min_length=8, max_length=20)],
    doctor_name: Annotated[str, Form(alias="doctorName", min_length=2, max_length=120)],
    requested_medicine: Annotated[str | None, Form(alias="requestedMedicine", max_length=200)] = None,
    instructions: Annotated[str | None, Form(alias="instructions", max_length=1000)] = None,
    user: CurrentUser = Depends(current_user),
):
    if not doctor_name.strip():
        raise ValidationError("The prescribing doctor's name is required.")
    validated = await validate_prescription_upload(file)
    record = await prescription_service.upload(
        user_id=user.id,
        upload=file,
        validated=validated,
        customer_name=customer_name,
        contact_number=contact_number,
        doctor_name=doctor_name,
        requested_medicine=requested_medicine,
        customer_notes=instructions,
    )
    return created(record, "Prescription uploaded. Awaiting pharmacist review.")


@router.get("/my-prescriptions", summary="List the customer's prescriptions")
def my_prescriptions(user: CurrentUser = Depends(current_user)):
    return ok(prescription_service.my_prescriptions(user.id), "Prescriptions retrieved.")


@router.get("/{prescription_id}", summary="Get one prescription with a signed download URL")
def get_prescription(prescription_id: str, user: CurrentUser = Depends(current_user)):
    return ok(prescription_service.get_prescription(prescription_id, user), "Prescription retrieved.")
