from datetime import UTC, timedelta
from hashlib import sha256
from secrets import token_hex
from typing import Literal

from fastapi import APIRouter, Depends, HTTPException, Query, Response
from pydantic import Field
from sqlalchemy import select

from . import models as m, services as svc
from .admin_operations import platform_admin
from .db import get_db
from .private_files import decode
from .schemas import Schema
from .security import actor

router = APIRouter(prefix="/api/v1/support", tags=["support"])
admin_router = APIRouter(prefix="/api/v1/admin/support", tags=["support"])
CODE_ACTION = "support.code.issue"
CODE_TTL = timedelta(minutes=15)


class Feedback(Schema):
    text_limits = {"image_base64": 940000}
    kind: Literal["suggestion", "bug"]
    description: str = Field(min_length=10, max_length=2000)
    client_key: str = Field(min_length=16, max_length=80)
    image_base64: str | None = Field(default=None, max_length=940000)
    support_code: str | None = Field(default=None, pattern=r"^[A-F0-9]{10}$")


def feedback_dto(row):
    return {
        "id": row.id,
        "kind": row.kind,
        "description": row.description,
        "has_image": row.image_hash is not None,
        "support_code": row.support_code,
        "created_at": row.created_at.astimezone(UTC),
    }


def own_codes(user):
    return select(m.Audit).where(
        m.Audit.branch_id == user.branch_id,
        m.Audit.actor_id == user.id,
        m.Audit.action == CODE_ACTION,
        m.Audit.created_at > m.now() - CODE_TTL,
    )


@router.post("/code")
def issue_code(user=Depends(actor), db=Depends(get_db)):
    svc.lock_branch(db, user)
    row = db.scalar(own_codes(user).order_by(m.Audit.created_at.desc()).limit(1))
    if row is None:
        row = m.Audit(
            branch_id=user.branch_id,
            actor_id=user.id,
            action=CODE_ACTION,
            resource_id=token_hex(5).upper(),
        )
        db.add(row)
        db.flush()
    return {
        "code": row.resource_id,
        "expires_at": row.created_at.astimezone(UTC) + CODE_TTL,
    }


@router.get("/feedback")
def history(user=Depends(actor), db=Depends(get_db)):
    return [
        feedback_dto(row)
        for row in db.scalars(
            select(m.SupportFeedback)
            .where(
                m.SupportFeedback.user_id == user.id,
                m.SupportFeedback.branch_id == user.branch_id,
            )
            .order_by(m.SupportFeedback.created_at.desc(), m.SupportFeedback.id.desc())
            .limit(30)
        )
    ]


@router.post("/feedback", status_code=201)
def submit_feedback(data: Feedback, user=Depends(actor), db=Depends(get_db)):
    svc.lock_branch(db, user)
    description = data.description.strip()
    if len(description) < 10:
        raise HTTPException(422, "Nhập mô tả từ 10 ký tự.")
    image = (
        decode(data.image_base64, images_only=True)[0] if data.image_base64 else None
    )
    image_hash = sha256(image).hexdigest() if image else None
    existing = db.scalar(
        select(m.SupportFeedback).where(
            m.SupportFeedback.branch_id == user.branch_id,
            m.SupportFeedback.user_id == user.id,
            m.SupportFeedback.client_key == data.client_key,
        )
    )
    if existing:
        if (
            existing.kind,
            existing.description,
            existing.image_hash,
            existing.support_code,
        ) != (data.kind, description, image_hash, data.support_code):
            raise HTTPException(409, "Lần gửi này đã ghi nhận nội dung khác.")
        return feedback_dto(existing)
    if data.support_code and not db.scalar(
        own_codes(user).where(m.Audit.resource_id == data.support_code).limit(1)
    ):
        raise HTTPException(422, "Mã hỗ trợ đã hết hạn hoặc không thuộc tài khoản này.")
    row = m.SupportFeedback(
        branch_id=user.branch_id,
        user_id=user.id,
        kind=data.kind,
        description=description,
        client_key=data.client_key,
        image=image,
        image_hash=image_hash,
        support_code=data.support_code,
    )
    db.add(row)
    db.flush()
    svc.audit(db, user, "support.feedback.create", row.id)
    return feedback_dto(row)


@admin_router.get("/feedback")
def review_feedback(
    code: str | None = Query(None, pattern=r"^[A-F0-9]{10}$"),
    user=Depends(platform_admin),
    db=Depends(get_db),
):
    rows = select(m.SupportFeedback)
    if code:
        rows = rows.where(m.SupportFeedback.support_code == code)
    return [
        feedback_dto(row)
        for row in db.scalars(
            rows.order_by(
                m.SupportFeedback.created_at.desc(), m.SupportFeedback.id.desc()
            ).limit(30)
        )
    ]


@admin_router.get("/feedback/{feedback_id}/image")
def review_image(feedback_id: str, user=Depends(platform_admin), db=Depends(get_db)):
    row = db.get(m.SupportFeedback, feedback_id)
    if row is None or row.image is None:
        raise HTTPException(404, "Không tìm thấy ảnh phản hồi.")
    return Response(
        row.image,
        media_type="image/jpeg",
        headers={"Cache-Control": "no-store", "X-Content-Type-Options": "nosniff"},
    )
