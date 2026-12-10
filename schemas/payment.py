from pydantic import BaseModel, ConfigDict
from decimal import Decimal
from datetime import datetime


class PaymentCreate(BaseModel):
    fee_id: str


class PaymentOrderResponse(BaseModel):
    payment_id: str
    razorpay_order_id: str
    amount: int
    currency: str
    key_id: str


class PaymentVerify(BaseModel):
    razorpay_order_id: str
    razorpay_payment_id: str
    razorpay_signature: str


class PaymentResponse(BaseModel):
    payment_id: str
    fee_id: str
    amount: Decimal
    currency: str
    razorpay_order_id: str | None
    razorpay_payment_id: str | None
    payment_status: str
    payment_method: str | None
    receipt_number: str | None
    created_at: datetime
    paid_at: datetime | None

    model_config = ConfigDict(from_attributes=True)