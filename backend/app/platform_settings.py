"""Versioned platform appearance and backup policy; never executes backup/restore."""

from datetime import datetime
from typing import Literal, Annotated
from uuid import uuid4

from fastapi import APIRouter, Depends, HTTPException
from pydantic import Field, model_validator
from sqlalchemy import DateTime, ForeignKey, Integer, String, select, text
from sqlalchemy.dialects.postgresql import JSONB
from sqlalchemy.orm import Mapped, mapped_column

from . import models as m
from .db import Base, get_db
from .schemas import Schema
from .security import require_live_session
from .admin_operations import platform_admin

router = APIRouter(prefix="/api/v1")


class PlatformSettings(Base):
    __tablename__ = "platform_settings"
    id: Mapped[int] = mapped_column(Integer, primary_key=True)
    version: Mapped[int] = mapped_column(Integer, default=0)
    data: Mapped[dict] = mapped_column(JSONB)
    updated_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=m.now)


class PlatformSettingsChange(Base):
    __tablename__ = "platform_settings_changes"
    id: Mapped[str] = mapped_column(
        String(36), primary_key=True, default=lambda: str(uuid4())
    )
    version: Mapped[int] = mapped_column(Integer, unique=True)
    actor_id: Mapped[str] = mapped_column(ForeignKey("users.id"))
    reason: Mapped[str] = mapped_column(String(500))
    changed_fields: Mapped[list] = mapped_column(JSONB)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=m.now)


SectionId = Literal[
    "hero", "models", "strategy", "workflow", "features", "roles", "faq", "start"
]
SECTION_IDS = (
    "hero",
    "models",
    "strategy",
    "workflow",
    "features",
    "roles",
    "faq",
    "start",
)


class Homepage(Schema):
    title: str = Field(min_length=5, max_length=160)
    subtitle: str = Field(min_length=10, max_length=400)
    accent: Literal["blue", "teal", "violet", "coral"] = "coral"
    background_color: str = Field(default="#ffffff", pattern=r"^#[0-9a-fA-F]{6}$")
    banner_color: str = Field(default="#244e43", pattern=r"^#[0-9a-fA-F]{6}$")
    text_color: str = Field(default="#30363b", pattern=r"^#[0-9a-fA-F]{6}$")
    font: Literal["system", "sans", "serif"] = "system"
    heading_size: int = Field(default=49, strict=True, ge=32, le=76)
    body_size: int = Field(default=16, strict=True, ge=14, le=22)
    banner_title: str = Field(
        default="Một đội ngũ. Cùng một nhịp.", min_length=1, max_length=120
    )
    banner_caption: str = Field(
        default="CON NGƯỜI LÀ ĐIỂM BẮT ĐẦU", min_length=1, max_length=100
    )
    section_order: list[SectionId] = Field(
        default_factory=lambda: list(SECTION_IDS), min_length=8, max_length=8
    )
    hidden_sections: list[SectionId] = Field(default_factory=list, max_length=7)
    section_titles: dict[
        SectionId, Annotated[str, Field(min_length=1, max_length=160)]
    ] = Field(default_factory=dict, max_length=7)

    @model_validator(mode="after")
    def valid_sections(self):
        if "hero" in self.section_titles:
            raise ValueError("Tiêu đề banner sử dụng trường title riêng.")
        if set(self.section_order) != set(SECTION_IDS):
            raise ValueError("Thứ tự phải chứa đủ mỗi vùng một lần.")
        if (
            len(set(self.hidden_sections)) != len(self.hidden_sections)
            or "hero" in self.hidden_sections
        ):
            raise ValueError("Không ẩn banner đầu trang hoặc lặp vùng ẩn.")
        return self


class BackupPolicy(Schema):
    retention_days: int = Field(strict=True, ge=1, le=365)
    frequency: Literal["daily", "weekly"]
    note: str = Field(default="", max_length=500)


class SettingsUpdate(Schema):
    version: int = Field(strict=True, ge=0)
    homepage: Homepage
    backup: BackupPolicy
    reason: str = Field(min_length=10, max_length=500)


DEFAULT = {
    "homepage": {
        "title": "Quản lý nhân sự gọn hơn. Vận hành quán nhịp nhàng hơn.",
        "subtitle": "Từ xếp ca, giao việc đến duyệt công và chốt lương cơ bản. KHub giúp chủ cơ sở và nhân viên theo dõi công việc rõ ràng trong cùng một không gian.",
        "accent": "coral",
    },
    "backup": {"retention_days": 30, "frequency": "daily", "note": ""},
}


admin = platform_admin


def output(row):
    values = row.data if row else DEFAULT
    return {
        "version": row.version if row else 0,
        "homepage": Homepage.model_validate(values["homepage"]).model_dump(),
        "backup": BackupPolicy.model_validate(values["backup"]).model_dump(),
        "updated_at": row.updated_at if row else None,
    }


@router.get("/public/site-settings")
def public_settings(db=Depends(get_db)):
    row = db.get(PlatformSettings, 1)
    return {"homepage": output(row)["homepage"]}


@router.get("/admin/settings")
def settings(user=Depends(admin), db=Depends(get_db)):
    return output(db.get(PlatformSettings, 1))


@router.put("/admin/settings")
def save_settings(data: SettingsUpdate, user=Depends(admin), db=Depends(get_db)):
    # Serializes first insert and later writes across different administrator accounts.
    db.execute(text("SELECT pg_advisory_xact_lock(74520319)"))
    live = db.scalar(
        select(m.User)
        .where(m.User.id == user.id)
        .with_for_update()
        .execution_options(populate_existing=True)
    )
    if not live or not live.active or live.role != "admin":
        raise HTTPException(403, "Quyền quản trị đã thay đổi.")
    # Match account-status writes: operator row before session row.
    require_live_session(db, user)
    row = db.get(PlatformSettings, 1)
    before = output(row)
    if data.version != before["version"]:
        raise HTTPException(409, "Cài đặt đã thay đổi. Tải lại trước khi lưu.")
    values = data.model_dump(exclude={"version", "reason"})
    changes = [key for key in values if values[key] != before[key]]
    if not changes:
        return before
    if not row:
        row = PlatformSettings(id=1, version=0, data={})
        db.add(row)
    row.data = values
    row.version += 1
    row.updated_at = m.now()
    db.add(
        PlatformSettingsChange(
            version=row.version,
            actor_id=user.id,
            reason=data.reason,
            changed_fields=changes,
        )
    )
    db.flush()
    return output(row)


@router.get("/admin/settings/history")
def history(user=Depends(admin), db=Depends(get_db)):
    rows = db.scalars(
        select(PlatformSettingsChange)
        .order_by(PlatformSettingsChange.version.desc())
        .limit(50)
    ).all()
    return {
        "items": [
            {
                "version": r.version,
                "changed_fields": r.changed_fields,
                "created_at": r.created_at,
                "reason": r.reason,
            }
            for r in rows
        ]
    }
