"""Platform service fee receipts, separate from tenant payroll or POS revenue."""

from datetime import datetime, timedelta, timezone
from calendar import monthrange
from uuid import UUID
from fastapi import APIRouter, Depends, HTTPException, Query, Request
from pydantic import Field
from sqlalchemy import DateTime, ForeignKey, Integer, String, Text, select, func
from sqlalchemy.orm import Mapped, mapped_column
from . import models as m
from .admin_operations import platform_admin
from .db import Base, get_db
from .schemas import Schema
from .security import require_live_session, verify_password
from .rate_limit import auth_limit

router = APIRouter(prefix="/api/v1/admin/revenue", tags=["Platform service receipts"])
HCM = timezone(timedelta(hours=7))


class ServiceReceipt(m.Identity, Base):
    __tablename__ = "platform_service_receipts"
    organization_id: Mapped[str] = mapped_column(ForeignKey("organizations.id"))
    actor_id: Mapped[str] = mapped_column(ForeignKey("users.id"))
    amount_vnd: Mapped[int] = mapped_column(Integer)
    reference: Mapped[str] = mapped_column(String(100), unique=True)
    note: Mapped[str] = mapped_column(Text)
    received_at: Mapped[datetime] = mapped_column(DateTime(timezone=True))
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=m.now)
    reversal_of: Mapped[str | None] = mapped_column(
        ForeignKey("platform_service_receipts.id"), unique=True
    )


class ReceiptCreate(Schema):
    organization_id: UUID
    amount_vnd: int = Field(strict=True, ge=1, le=2_000_000_000)
    reference: str = Field(min_length=3, max_length=100, pattern=r"^[A-Za-z0-9._-]+$")
    note: str = Field(min_length=10, max_length=300)
    received_at: datetime
    password: str = Field(min_length=1, max_length=128)


class Reversal(Schema):
    reason: str = Field(min_length=10, max_length=300)
    password: str = Field(min_length=1, max_length=128)


def confirm(db, user, password):
    live = db.scalar(
        select(m.User)
        .where(m.User.id == user.id)
        .with_for_update()
        .execution_options(populate_existing=True)
    )
    if not live or not live.active or live.role != "admin":
        raise HTTPException(403, "Quyền quản trị đã thay đổi.")
    require_live_session(db, user)
    if not verify_password(live.password_hash, password):
        raise HTTPException(403, "Mật khẩu xác nhận không đúng.")


def metadata(db, row):
    return {
        "id": row.id,
        "organization_name": db.get(m.Organization, row.organization_id).name,
        "amount_vnd": row.amount_vnd,
        "reference": row.reference,
        "note": row.note,
        "received_at": row.received_at,
        "created_at": row.created_at,
        "reversal_of": row.reversal_of,
        "reversed": bool(
            db.scalar(
                select(ServiceReceipt.id).where(ServiceReceipt.reversal_of == row.id)
            )
        ),
    }


@router.get("")
def listing(
    month: str = Query(pattern=r"^\d{4}-(0[1-9]|1[0-2])$"),
    page: int = Query(1, ge=1),
    user=Depends(platform_admin),
    db=Depends(get_db),
):
    year, mo = map(int, month.split("-"))
    if not 2000 <= year <= 2100:
        raise HTTPException(422, "Năm ngoài phạm vi hỗ trợ.")
    start = datetime(year, mo, 1, tzinfo=HCM)
    end = start + timedelta(days=monthrange(year, mo)[1])
    stmt = select(ServiceReceipt).where(
        ServiceReceipt.received_at >= start, ServiceReceipt.received_at < end
    )
    total = db.scalar(select(func.count()).select_from(stmt.subquery()))
    net = db.scalar(
        select(func.coalesce(func.sum(ServiceReceipt.amount_vnd), 0)).where(
            ServiceReceipt.received_at >= start, ServiceReceipt.received_at < end
        )
    )
    gross = db.scalar(
        select(func.coalesce(func.sum(ServiceReceipt.amount_vnd), 0)).where(
            ServiceReceipt.received_at >= start,
            ServiceReceipt.received_at < end,
            ServiceReceipt.amount_vnd > 0,
        )
    )
    return {
        "month": month,
        "currency": "VND",
        "source": "platform_service_receipts",
        "net_vnd": net,
        "gross_vnd": gross,
        "reversed_vnd": gross - net,
        "total": total,
        "page_size": 30,
        "items": [
            metadata(db, r)
            for r in db.scalars(
                stmt.order_by(ServiceReceipt.received_at.desc(), ServiceReceipt.id)
                .offset((page - 1) * 30)
                .limit(30)
            )
        ],
    }


@router.post("", status_code=201)
def create(
    data: ReceiptCreate,
    request: Request,
    user=Depends(platform_admin),
    db=Depends(get_db),
):
    auth_limit(request, "admin-finance-confirm", user.id)
    confirm(db, user, data.password)
    if not db.get(m.Organization, str(data.organization_id)):
        raise HTTPException(404, "Không tìm thấy doanh nghiệp.")
    if (
        data.received_at.year < 2000
        or data.received_at.tzinfo is None
        or data.received_at > m.now() + timedelta(minutes=5)
    ):
        raise HTTPException(422, "Thời điểm thu cần múi giờ và không ở tương lai.")
    if data.reference.startswith("REV-"):
        raise HTTPException(422, "Tiền tố REV- dành cho bút toán điều chỉnh.")
    if db.scalar(
        select(ServiceReceipt.id).where(ServiceReceipt.reference == data.reference)
    ):
        raise HTTPException(409, "Mã chứng từ đã được ghi nhận.")
    row = ServiceReceipt(
        organization_id=str(data.organization_id),
        actor_id=user.id,
        amount_vnd=data.amount_vnd,
        reference=data.reference,
        note=data.note,
        received_at=data.received_at,
    )
    db.add(row)
    db.flush()
    db.add(
        m.Audit(
            branch_id=user.branch_id,
            actor_id=user.id,
            action="platform.receipt.create",
            resource_id=row.id,
        )
    )
    return metadata(db, row)


@router.post("/{rid}/reverse", status_code=201)
def reverse(
    rid: UUID,
    data: Reversal,
    request: Request,
    user=Depends(platform_admin),
    db=Depends(get_db),
):
    auth_limit(request, "admin-finance-confirm", user.id)
    confirm(db, user, data.password)
    row = db.scalar(
        select(ServiceReceipt).where(ServiceReceipt.id == str(rid)).with_for_update()
    )
    if not row:
        raise HTTPException(404, "Không tìm thấy chứng từ.")
    if row.amount_vnd <= 0 or db.scalar(
        select(ServiceReceipt.id).where(ServiceReceipt.reversal_of == row.id)
    ):
        raise HTTPException(409, "Chứng từ đã được đảo hoặc không thể đảo.")
    reversal = ServiceReceipt(
        organization_id=row.organization_id,
        actor_id=user.id,
        amount_vnd=-row.amount_vnd,
        reference="REV-" + row.id,
        note=data.reason,
        received_at=m.now(),
        reversal_of=row.id,
    )
    db.add(reversal)
    db.flush()
    db.add(
        m.Audit(
            branch_id=user.branch_id,
            actor_id=user.id,
            action="platform.receipt.reverse",
            resource_id=reversal.id,
        )
    )
    return metadata(db, reversal)
