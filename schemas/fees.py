from datetime import date
from typing import Annotated, Literal, Optional
from pydantic import BaseModel, ConfigDict, Field, model_validator
from decimal import Decimal

class Fees(BaseModel):
    model_config = ConfigDict(extra="forbid")

    fee_id: Annotated[str, Field(..., description="Fee ID", examples=["F001"])]
    student_id: Annotated[str, Field(..., description="Student ID", examples=["S001"])]
    academic_year: Annotated[str, Field(..., description="Academic Year", examples=["2026-2027"])]
    semester: Annotated[int, Field(..., ge=1, le=8, description="Semester")]
    tuition_fee: Annotated[Decimal, Field(..., ge=0, description="Tuition Fee")]
    library_fee: Annotated[Decimal, Field(default=0, ge=0, description="Library Fee")] = 0
    exam_fee: Annotated[Decimal, Field(default=0, ge=0, description="Exam Fee")] = 0
    hostel_fee: Annotated[Decimal, Field(default=0, ge=0, description="Hostel Fee")] = 0
    transport_fee: Annotated[Decimal, Field(default=0, ge=0, description="Transport Fee")] = 0
    other_fee: Annotated[Decimal, Field(default=0, ge=0, description="Other Fee")] = 0
    total_fee: Annotated[Decimal, Field(..., ge=0, description="Total Fee")]
    paid_amount: Annotated[Decimal, Field(..., ge=0, description="Paid Amount")]
    pending_amount: Annotated[Decimal, Field(..., ge=0, description="Pending Amount")]
    payment_status: Annotated[Literal["Paid", "Partial", "Pending"], Field(..., description="Payment Status")]
    payment_method: Annotated[Literal["Cash", "UPI", "Card", "Net Banking"], Field(..., description="Payment Method")]
    payment_date: Annotated[Optional[date], Field(default=None, description="Payment Date")] = None
    transaction_id: Annotated[Optional[str], Field(default=None, description="Transaction ID", examples=["TXN123456"])] = None
    remarks: Annotated[Optional[str], Field(default=None, max_length=255, description="Remarks")] = None

    @model_validator(mode="after")
    def validate_fee_integrity(self):
        component_sum = (
            self.tuition_fee
            + self.library_fee
            + self.exam_fee
            + self.hostel_fee
            + self.transport_fee
            + self.other_fee
        )
        if abs(self.total_fee - component_sum) > 1e-6:
            raise ValueError("total_fee must equal sum of all fee components")
        if abs((self.paid_amount + self.pending_amount) - self.total_fee) > 1e-6:
            raise ValueError("paid_amount + pending_amount must equal total_fee")
        if self.payment_status == "Paid" and self.pending_amount > 1e-6:
            raise ValueError("Paid status requires pending_amount == 0")
        if self.payment_status == "Pending" and self.paid_amount > 1e-6:
            raise ValueError("Pending status requires paid_amount == 0")
        if self.payment_status == "Partial" and (self.paid_amount <= 0 or self.pending_amount <= 0):
            raise ValueError("Partial status requires both paid_amount > 0 and pending_amount > 0")
        return self


class UpdateFees(BaseModel):
    model_config = ConfigDict(extra="forbid")

    academic_year: Annotated[Optional[str], Field(description="Academic Year", examples=["2026-2027"])] = None
    semester: Annotated[Optional[int], Field(ge=1, le=8, description="Semester")] = None
    tuition_fee: Annotated[Optional[Decimal], Field(ge=0, description="Tuition Fee")] = None
    library_fee: Annotated[Optional[Decimal], Field(ge=0, description="Library Fee")] = None
    exam_fee: Annotated[Optional[Decimal], Field(ge=0, description="Exam Fee")] = None
    hostel_fee: Annotated[Optional[Decimal], Field(ge=0, description="Hostel Fee")] = None
    transport_fee: Annotated[Optional[Decimal], Field(ge=0, description="Transport Fee")] = None
    other_fee: Annotated[Optional[Decimal], Field(ge=0, description="Other Fee")] = None
    total_fee: Annotated[Optional[Decimal], Field(ge=0, description="Total Fee")] = None
    paid_amount: Annotated[Optional[Decimal], Field(ge=0, description="Paid Amount")] = None
    pending_amount: Annotated[Optional[Decimal], Field(ge=0, description="Pending Amount")] = None
    payment_status: Annotated[Optional[Literal["Paid", "Partial", "Pending"]], Field(description="Payment Status")] = None
    payment_method: Annotated[Optional[Literal["Cash", "UPI", "Card", "Net Banking"]], Field(description="Payment Method")] = None
    payment_date: Annotated[Optional[date], Field(description="Payment Date")] = None
    transaction_id: Annotated[Optional[str], Field(description="Transaction ID", examples=["TXN123456"])] = None
    remarks: Annotated[Optional[str], Field(max_length=255, description="Remarks")] = None


class SearchFees(BaseModel):
    fee_id: Annotated[Optional[str], Field(description="Fee ID")] = None
    student_id: Annotated[Optional[str], Field(description="Student ID")] = None
    academic_year: Annotated[Optional[str], Field(description="Academic Year")] = None
    semester: Annotated[Optional[int], Field(ge=1, le=8, description="Semester")] = None
    tuition_fee: Annotated[Optional[Decimal], Field(ge=0, description="Tuition Fee")] = None
    library_fee: Annotated[Optional[Decimal], Field(ge=0, description="Library Fee")] = None
    exam_fee: Annotated[Optional[Decimal], Field(ge=0, description="Exam Fee")] = None
    hostel_fee: Annotated[Optional[Decimal], Field(ge=0, description="Hostel Fee")] = None
    transport_fee: Annotated[Optional[Decimal], Field(ge=0, description="Transport Fee")] = None
    other_fee: Annotated[Optional[Decimal], Field(ge=0, description="Other Fee")] = None
    total_fee: Annotated[Optional[Decimal], Field(ge=0, description="Total Fee")] = None
    paid_amount: Annotated[Optional[Decimal], Field(ge=0, description="Paid Amount")] = None
    pending_amount: Annotated[Optional[Decimal], Field(ge=0, description="Pending Amount")] = None
    payment_status: Annotated[Optional[Literal["Paid", "Partial", "Pending"]], Field(description="Payment Status")] = None
    payment_method: Annotated[Optional[Literal["Cash", "UPI", "Card", "Net Banking"]], Field(description="Payment Method")] = None
    payment_date: Annotated[Optional[date], Field(description="Payment Date")] = None
    transaction_id: Annotated[Optional[str], Field(description="Transaction ID")] = None
    sort_by: Annotated[
        Optional[
            Literal[
                "fee_id",
                "student_id",
                "academic_year",
                "semester",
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
            ]
        ],
        Field(description="Sort By"),
    ] = None
    sort_order: Annotated[Optional[Literal["asc", "desc"]], Field(description="Sort Order")] = "asc"
    page: Annotated[int, Field(ge=1, description="Page Number")] = 1
    limit: Annotated[int, Field(ge=1, le=100, description="Records Per Page")] = 10


class FeesResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    fee_id: str
    student_id: str
    academic_year: str
    semester: int
    tuition_fee: Decimal
    library_fee: Decimal
    exam_fee: Decimal
    hostel_fee: Decimal
    transport_fee: Decimal
    other_fee: Decimal
    total_fee: Decimal
    paid_amount: Decimal
    pending_amount: Decimal
    payment_status: str
    payment_method: str
    payment_date: Optional[date] = None
    transaction_id: Optional[str] = None
    remarks: Optional[str] = None
