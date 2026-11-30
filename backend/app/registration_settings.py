"""Registration review is a weekly receipt, separate from validated schedule publication."""

from datetime import datetime, time, timedelta
from zoneinfo import ZoneInfo
from fastapi import APIRouter, Depends, HTTPException
from pydantic import Field, model_validator
from sqlalchemy import select
from . import models as m, services as svc
from .security import owner
from .db import get_db, SessionLocal
from .schemas import Schema

router = APIRouter(prefix="/api/v1/registration-settings")
ZONE = ZoneInfo("Asia/Ho_Chi_Minh")


class Settings(Schema):
    enabled: bool = True
    show_count: bool = True
    show_names: bool = True
    open_day: int = Field(default=0, ge=0, le=6)
    open_time: str = Field(default="00:00", pattern=r"^([01]\d|2[0-3]):[0-5]\d$")
    close_day: int = Field(default=4, ge=0, le=6)
    close_time: str = Field(default="23:59", pattern=r"^([01]\d|2[0-3]):[0-5]\d$")
    advance_weeks: int = Field(default=1, ge=1, le=12)
    auto_review: bool = False
    version: int = Field(default=0, ge=0)

    @model_validator(mode="after")
    def interval(self):
        if (self.open_day, self.open_time) >= (self.close_day, self.close_time):
            raise ValueError("Giờ đóng đăng ký phải sau giờ mở trong tuần.")
        return self


def policy(db, branch_id):
    row = db.get(m.RegistrationPolicy, branch_id)
    return Settings(**row.settings, version=row.version) if row else Settings()


def window(period, config):
    target = period.start_at.astimezone(ZONE).date()
    monday = target - timedelta(days=target.weekday(), weeks=config.advance_weeks)
    start = datetime.combine(
        monday + timedelta(days=config.open_day),
        time.fromisoformat(config.open_time),
        ZONE,
    )
    end = datetime.combine(
        monday + timedelta(days=config.close_day),
        time.fromisoformat(config.close_time),
        ZONE,
    ) + timedelta(minutes=1)
    return start, min(end, period.deadline)


def allowed(db, period):
    if db.get(m.RegistrationReview, period.id):
        raise HTTPException(
            409, "Tuần đăng ký đã được duyệt, không thể thay đổi đăng ký."
        )
    if not db.get(m.RegistrationPolicy, period.branch_id):
        return
    config = policy(db, period.branch_id)
    start, end = window(period, config)
    if not config.enabled or not start <= m.now() < end:
        raise HTTPException(409, "Chưa đến giờ mở hoặc đã đóng đăng ký lịch tuần này.")


@router.get("")
def get(user=Depends(owner), db=Depends(get_db)):
    return policy(db, user.branch_id)


@router.put("")
def save(data: Settings, user=Depends(owner), db=Depends(get_db)):
    branch = svc.lock_branch(db, user)
    row = db.get(m.RegistrationPolicy, user.branch_id)
    svc.expected(row.version if row else 0, data.version)
    if not row:
        row = m.RegistrationPolicy(branch_id=user.branch_id)
        db.add(row)
    row.settings = data.model_dump(exclude={"version"})
    row.version = data.version + 1
    branch.revision += 1
    svc.audit(db, user, "registration.policy.update", branch.id)
    return {**row.settings, "version": row.version}


def snapshot(db, period):
    return [
        {"employee_id": r.employee_id, "shift_id": r.shift_id}
        for r in db.scalars(
            select(m.Registration)
            .join(m.Shift, m.Shift.id == m.Registration.shift_id)
            .where(m.Shift.period_id == period.id)
            .order_by(m.Registration.employee_id, m.Registration.shift_id)
        )
    ]


@router.get("/{pid}/review")
def status(pid: str, user=Depends(owner), db=Depends(get_db)):
    period = svc.scoped(db, m.Period, pid, user.branch_id)
    row = db.get(m.RegistrationReview, pid)
    config = policy(db, user.branch_id)
    start, end = window(period, config)
    return {
        "reviewed": bool(row),
        "created_at": row.created_at if row else None,
        "count": len(row.snapshot) if row else 0,
        "opens_at": start,
        "closes_at": end,
    }


@router.post("/{pid}/review")
def review(pid: str, user=Depends(owner), db=Depends(get_db)):
    svc.lock_branch(db, user)
    period = svc.scoped(db, m.Period, pid, user.branch_id)
    if db.get(m.RegistrationReview, pid):
        raise HTTPException(409, "Tuần này đã được duyệt đăng ký một lần.")
    if db.get(m.RegistrationPolicy, user.branch_id):
        _, end = window(period, policy(db, user.branch_id))
        if m.now() < end:
            raise HTTPException(
                409, "Chưa đến thời gian duyệt; đợt đăng ký vẫn đang mở."
            )
    rows = snapshot(db, period)
    if not rows:
        raise HTTPException(422, "Tuần chưa có đăng ký để duyệt.")
    db.add(m.RegistrationReview(period_id=pid, actor_id=user.id, snapshot=rows))
    period.registration_open = False
    svc.audit(db, user, "registration.week.review", pid)
    return {"reviewed": True, "count": len(rows)}


def run_registration_reviews():
    with SessionLocal.begin() as db:
        policies = db.scalars(select(m.RegistrationPolicy)).all()
        for row in policies:
            config = policy(db, row.branch_id)
            if not config.enabled or not config.auto_review:
                continue
            branch = db.scalar(
                select(m.Branch).where(m.Branch.id == row.branch_id).with_for_update()
            )
            db.refresh(row)
            config = policy(db, row.branch_id)
            if not branch.active or not config.enabled or not config.auto_review:
                continue
            for period in db.scalars(
                select(m.Period).where(
                    m.Period.branch_id == row.branch_id,
                    m.Period.start_at > m.now(),
                    m.Period.registration_open.is_(True),
                )
            ):
                _, end = window(period, config)
                if m.now() < end or db.get(m.RegistrationReview, period.id):
                    continue
                rows = snapshot(db, period)
                if rows:
                    db.add(
                        m.RegistrationReview(
                            period_id=period.id, actor_id=None, snapshot=rows
                        )
                    )
                    period.registration_open = False
