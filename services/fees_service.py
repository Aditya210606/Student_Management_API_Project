import logging
from fastapi import HTTPException
from fastapi.responses import JSONResponse
from sqlalchemy.orm import Session

from database.session import sort_and_paginate
from models.fees import FeesModel
from models.student import Student as StudentModel
from schemas.fees import Fees, FeesResponse, SearchFees, UpdateFees

logger = logging.getLogger("college_erp.security")

PROTECTED_PAYMENT_FIELDS = {
    "tuition_fee",
    "library_fee",
    "exam_fee",
    "hostel_fee",
    "transport_fee",
    "other_fee",
    "total_fee",
    "paid_amount",
    "pending_amount",
    "payment_status",
    "payment_method",
    "payment_date",
    "transaction_id",
}


def create_fees_service(fees: Fees, db: Session):
    if db.query(FeesModel).filter(FeesModel.fee_id == fees.fee_id).first():
        raise HTTPException(status_code=409, detail="Fee record already exists")

    if not db.query(StudentModel).filter(StudentModel.student_id == fees.student_id).first():
        raise HTTPException(status_code=404, detail="Student not found")

    new_fee = FeesModel(
        fee_id=fees.fee_id,
        student_id=fees.student_id,
        academic_year=fees.academic_year,
        semester=fees.semester,
        tuition_fee=fees.tuition_fee,
        library_fee=fees.library_fee,
        exam_fee=fees.exam_fee,
        hostel_fee=fees.hostel_fee,
        transport_fee=fees.transport_fee,
        other_fee=fees.other_fee,
        total_fee=fees.total_fee,
        paid_amount=fees.paid_amount,
        pending_amount=fees.pending_amount,
        payment_status=fees.payment_status,
        payment_method=fees.payment_method,
        payment_date=fees.payment_date,
        transaction_id=fees.transaction_id,
        remarks=fees.remarks,
    )

    db.add(new_fee)
    db.commit()
    db.refresh(new_fee)
    logger.info("Fee record created: fee_id=%s student_id=%s", new_fee.fee_id, new_fee.student_id)
    return JSONResponse(status_code=201, content={"message": "Fee record created successfully"})


def view_all_fees_service(db: Session, current_user: dict):
    role = current_user["role"]
    user = current_user["user"]
    if role == "admin":
        return db.query(FeesModel).all()
    if role == "student":
        return db.query(FeesModel).filter(FeesModel.student_id == user.student_id).all()
    raise HTTPException(status_code=403, detail="Insufficient permissions")


def search_fees_service(filters: SearchFees, db: Session, current_user: dict):
    role = current_user["role"]
    user = current_user["user"]

    query = db.query(FeesModel)
    if role == "student":
        if filters.student_id and filters.student_id != user.student_id:
            raise HTTPException(status_code=403, detail="Access denied: cannot view another student's fee records")
        query = query.filter(FeesModel.student_id == user.student_id)

    total_fees = query.count()

    if filters.fee_id:
        query = query.filter(FeesModel.fee_id == filters.fee_id)
    if filters.student_id:
        query = query.filter(FeesModel.student_id == filters.student_id)
    if filters.academic_year:
        query = query.filter(FeesModel.academic_year == filters.academic_year)
    if filters.semester is not None:
        query = query.filter(FeesModel.semester == filters.semester)
    if filters.tuition_fee is not None:
        query = query.filter(FeesModel.tuition_fee == filters.tuition_fee)
    if filters.library_fee is not None:
        query = query.filter(FeesModel.library_fee == filters.library_fee)
    if filters.exam_fee is not None:
        query = query.filter(FeesModel.exam_fee == filters.exam_fee)
    if filters.hostel_fee is not None:
        query = query.filter(FeesModel.hostel_fee == filters.hostel_fee)
    if filters.transport_fee is not None:
        query = query.filter(FeesModel.transport_fee == filters.transport_fee)
    if filters.other_fee is not None:
        query = query.filter(FeesModel.other_fee == filters.other_fee)
    if filters.total_fee is not None:
        query = query.filter(FeesModel.total_fee == filters.total_fee)
    if filters.paid_amount is not None:
        query = query.filter(FeesModel.paid_amount == filters.paid_amount)
    if filters.pending_amount is not None:
        query = query.filter(FeesModel.pending_amount == filters.pending_amount)
    if filters.payment_status:
        query = query.filter(FeesModel.payment_status == filters.payment_status)
    if filters.payment_method:
        query = query.filter(FeesModel.payment_method == filters.payment_method)
    if filters.payment_date:
        query = query.filter(FeesModel.payment_date == filters.payment_date)
    if filters.transaction_id:
        query = query.filter(FeesModel.transaction_id == filters.transaction_id)

    filtered_fees, fees = sort_and_paginate(query, FeesModel, filters)

    return {
        "total_fees": total_fees,
        "filtered_fees": filtered_fees,
        "page": filters.page,
        "limit": filters.limit,
        "fees": [FeesResponse.model_validate(f) for f in fees],
    }


def view_particular_fee_service(fee_id: str, db: Session, current_user: dict):
    particular_fee = db.query(FeesModel).filter(FeesModel.fee_id == fee_id).first()
    if not particular_fee:
        raise HTTPException(status_code=404, detail="Fee record not found")

    if current_user["role"] == "student" and particular_fee.student_id != current_user["user"].student_id:
        raise HTTPException(status_code=403, detail="Access denied: cannot view another student's fee record")

    return particular_fee


def update_fee_info_service(fee_id: str, update_fee: UpdateFees, db: Session):
    existing_fee = db.query(FeesModel).filter(FeesModel.fee_id == fee_id).first()
    if not existing_fee:
        raise HTTPException(status_code=404, detail="Fee record not found")

    update_data = update_fee.model_dump(exclude_unset=True)

    # Completed payment integrity check
    is_completed_payment = existing_fee.payment_status == "Paid" or (
        existing_fee.transaction_id is not None and existing_fee.paid_amount > 0
    )
    if is_completed_payment and (set(update_data.keys()) & PROTECTED_PAYMENT_FIELDS):
        raise HTTPException(
            status_code=403,
            detail="Completed payment transactions cannot be directly modified",
        )

    merged = {
        "tuition_fee": update_data.get("tuition_fee", existing_fee.tuition_fee),
        "library_fee": update_data.get("library_fee", existing_fee.library_fee),
        "exam_fee": update_data.get("exam_fee", existing_fee.exam_fee),
        "hostel_fee": update_data.get("hostel_fee", existing_fee.hostel_fee),
        "transport_fee": update_data.get("transport_fee", existing_fee.transport_fee),
        "other_fee": update_data.get("other_fee", existing_fee.other_fee),
        "total_fee": update_data.get("total_fee", existing_fee.total_fee),
        "paid_amount": update_data.get("paid_amount", existing_fee.paid_amount),
        "pending_amount": update_data.get("pending_amount", existing_fee.pending_amount),
        "payment_status": update_data.get("payment_status", existing_fee.payment_status),
    }

    component_sum = (
        merged["tuition_fee"]
        + merged["library_fee"]
        + merged["exam_fee"]
        + merged["hostel_fee"]
        + merged["transport_fee"]
        + merged["other_fee"]
    )
    if abs(merged["total_fee"] - component_sum) > 1e-6:
        raise HTTPException(status_code=422, detail="total_fee must equal sum of all fee components")
    if abs((merged["paid_amount"] + merged["pending_amount"]) - merged["total_fee"]) > 1e-6:
        raise HTTPException(status_code=422, detail="paid_amount + pending_amount must equal total_fee")
    if merged["payment_status"] == "Paid" and merged["pending_amount"] > 1e-6:
        raise HTTPException(status_code=422, detail="Paid status requires pending_amount == 0")
    if merged["payment_status"] == "Pending" and merged["paid_amount"] > 1e-6:
        raise HTTPException(status_code=422, detail="Pending status requires paid_amount == 0")
    if merged["payment_status"] == "Partial" and (merged["paid_amount"] <= 0 or merged["pending_amount"] <= 0):
        raise HTTPException(status_code=422, detail="Partial status requires both paid_amount > 0 and pending_amount > 0")

    for key, value in update_data.items():
        setattr(existing_fee, key, value)

    db.commit()
    db.refresh(existing_fee)
    logger.info("Fee record updated: fee_id=%s", fee_id)
    return JSONResponse(status_code=200, content={"message": "Fee record updated successfully"})


def delete_fee_service(fee_id: str, db: Session):
    fee = db.query(FeesModel).filter(FeesModel.fee_id == fee_id).first()
    if not fee:
        raise HTTPException(status_code=404, detail="Fee record not found")

    if fee.paid_amount > 0 or fee.payment_status in ("Paid", "Partial") or fee.transaction_id is not None:
        raise HTTPException(
            status_code=403,
            detail="Completed or partially paid fee records cannot be deleted",
        )

    db.delete(fee)
    db.commit()
    logger.info("Fee record deleted: fee_id=%s", fee_id)
    return JSONResponse(status_code=200, content={"message": f"{fee_id} fee record deleted successfully"})
