"""Explicitly public totals only; never return tenant or employee records."""

from datetime import datetime, timedelta, timezone
from threading import Lock
from time import monotonic

from fastapi import APIRouter, Depends, HTTPException, Request
from pydantic import BaseModel, Field
from sqlalchemy import func, select

from .db import get_db
from .models import ActiveAssignment, Assignment, Branch, Employee, now
from .rate_limit import client_address, limiter

router = APIRouter(prefix="/api/v1/public", tags=["Public totals"])
VIETNAM = timezone(timedelta(hours=7))
REFRESH_SECONDS = 60
_lock = Lock()
_snapshot = None
_expires = 0.0


class PublicMetrics(BaseModel):
    day: str
    timezone: str = "Asia/Ho_Chi_Minh"
    updated_at: datetime
    refresh_seconds: int = REFRESH_SECONDS
    active_employees: int = Field(ge=0)
    shifts_today: int = Field(ge=0)
    scheduled_minutes_today: int = Field(ge=0)


def aggregate_metrics(db, at):
    start = at.astimezone(VIETNAM).replace(hour=0, minute=0, second=0, microsecond=0)
    end = start + timedelta(days=1)
    live_branches = select(Branch.id).where(
        Branch.active.is_(True), Branch.demo.is_(False)
    )
    employees = (
        select(func.count(Employee.id))
        .where(Employee.active.is_(True), Employee.branch_id.in_(live_branches))
        .scalar_subquery()
    )
    active = ActiveAssignment
    overlap = (
        active.branch_id.in_(live_branches),
        active.start_at < end,
        active.end_at > start,
    )
    shifts = (
        select(func.count(func.distinct(Assignment.shift_id)))
        .join(active, active.assignment_id == Assignment.id)
        .where(*overlap)
        .scalar_subquery()
    )
    # Clip overnight assignments to the current Vietnamese calendar day.
    seconds = func.extract(
        "epoch", func.least(active.end_at, end) - func.greatest(active.start_at, start)
    )
    minutes = (
        select(func.floor(func.coalesce(func.sum(seconds), 0) / 60))
        .where(*overlap)
        .scalar_subquery()
    )
    employee_total, shift_total, minute_total = db.execute(
        select(employees, shifts, minutes)
    ).one()
    return PublicMetrics(
        day=start.date().isoformat(),
        updated_at=at,
        active_employees=employee_total,
        shifts_today=shift_total,
        scheduled_minutes_today=int(minute_total),
    )


@router.get("/metrics", response_model=PublicMetrics)
def public_metrics(request: Request, db=Depends(get_db)):
    # No date, branch, employee or search dimensions can narrow these totals.
    if request.query_params or request.headers.get("X-Branch-ID"):
        raise HTTPException(400, "Số liệu công khai không hỗ trợ bộ lọc.")
    limiter.check("public-metrics", client_address(request), maximum=20, seconds=60)
    global _snapshot, _expires
    at = now()
    with _lock:
        if (
            _snapshot is not None
            and monotonic() < _expires
            and _snapshot.day == at.astimezone(VIETNAM).date().isoformat()
        ):
            return _snapshot
        _snapshot = aggregate_metrics(db, at)
        _expires = monotonic() + REFRESH_SECONDS
        return _snapshot
