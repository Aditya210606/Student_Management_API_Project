from sqlalchemy import String, ForeignKey, Numeric, DateTime
from sqlalchemy.orm import Mapped, mapped_column
from datetime import datetime, timezone
from decimal import Decimal
from uuid import uuid4

from database.base import Base


class PaymentModel(Base):

    __tablename__ = "payments"

    payment_id: Mapped[str] = mapped_column( String(36), primary_key=True, default=lambda: str(uuid4()))

    fee_id: Mapped[str] = mapped_column( ForeignKey("fees.fee_id"), nullable=False, index=True)

    amount: Mapped[Decimal] = mapped_column( Numeric(12, 2), nullable=False )

    currency: Mapped[str] = mapped_column( String(3), default="INR", nullable=False)

    razorpay_order_id: Mapped[str | None] = mapped_column( String(100), unique=True, nullable=True)

    razorpay_payment_id: Mapped[str | None] = mapped_column( String(100), unique=True, nullable=True)

    payment_status: Mapped[str] = mapped_column( String(20), default="pending", nullable=False)

    payment_method: Mapped[str | None] = mapped_column( String(20), nullable=True)

    receipt_number: Mapped[str | None] = mapped_column( String(100), unique=True, nullable=True)

    created_at: Mapped[datetime] = mapped_column( DateTime(timezone=True), default=lambda: datetime.now(timezone.utc), nullable=False)

    paid_at: Mapped[datetime | None] = mapped_column( DateTime(timezone=True), nullable=True)