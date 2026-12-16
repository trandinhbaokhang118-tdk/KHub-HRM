"""Read-only platform trends, with local period boundaries and fair comparisons."""

from calendar import monthrange
from datetime import date, datetime, timedelta

from fastapi import APIRouter, Depends, HTTPException, Query
from fastapi.responses import StreamingResponse
from .analytics_events import feed
from sqlalchemy import case, func, select

from . import models as m
from .admin_operations import platform_admin
from .admin_revenue import HCM, ServiceReceipt
from .db import get_db

router = APIRouter(prefix="/api/v1/admin/analytics", tags=["Platform analytics"])


@router.get("/events")
def analytics_events(user=Depends(platform_admin), db=Depends(get_db)):
    expires = min(user._token_exp, m.now().timestamp() + 120)
    db.close()
    return StreamingResponse(
        feed.events(expires),
        media_type="text/event-stream",
        headers={"X-Accel-Buffering": "no"},
    )


def month_start(year, month):
    return datetime(year, month, 1, tzinfo=HCM)


def shift_month(start, delta):
    index = start.year * 12 + start.month - 1 + delta
    return month_start(index // 12, index % 12 + 1)


def bounds(mode, anchor):
    if mode == "day":
        start = datetime.combine(anchor, datetime.min.time(), HCM)
        return start, start + timedelta(days=1), start - timedelta(days=1), "hour"
    if mode == "month":
        start = month_start(anchor.year, anchor.month)
        return start, shift_month(start, 1), shift_month(start, -1), "day"
    if mode == "quarter":
        start = month_start(anchor.year, ((anchor.month - 1) // 3) * 3 + 1)
        return start, shift_month(start, 3), shift_month(start, -3), "month"
    start = month_start(anchor.year, 1)
    return start, shift_month(start, 12), shift_month(start, -12), "month"


def aligned_previous(now, start, previous, end):
    """Same local calendar position; Feb is capped at its actual month end."""
    month_offset = (now.year - start.year) * 12 + now.month - start.month
    target = shift_month(previous, month_offset)
    if now.day > monthrange(target.year, target.month)[1]:
        return min(shift_month(target, 1), end)
    return min(
        target.replace(
            day=now.day,
            hour=now.hour,
            minute=now.minute,
            second=now.second,
            microsecond=now.microsecond,
        ),
        end,
    )


def change(current, previous):
    delta = current - previous
    return {
        "current": current,
        "previous": previous,
        "delta": delta,
        "percent": round(delta / previous * 100, 2) if previous > 0 else None,
    }


@router.get("")
def analytics(
    mode: str = Query("month", pattern="^(day|month|quarter|year)$"),
    anchor: date = Query(...),
    source: str = Query("receipts", pattern="^(receipts|sepay)$"),
    user=Depends(platform_admin),
    db=Depends(get_db),
):
    if not 2000 <= anchor.year <= 2100:
        raise HTTPException(422, "Năm được hỗ trợ từ 2000 đến 2100.")
    now = m.now().astimezone(HCM)
    start, end, previous, grain = bounds(mode, anchor)
    cutoff = min(max(now, start), end)
    previous_end = start
    if now < start:
        previous_cutoff = previous
    elif now >= end:
        previous_cutoff = previous_end
    elif mode == "day":
        previous_cutoff = previous + (cutoff - start)
    else:
        previous_cutoff = aligned_previous(cutoff, start, previous, previous_end)

    if source == "sepay":
        order = m.SubscriptionOrder
        posted_at, amount = order.paid_at, order.amount_vnd
        confirmed = (
            order.environment == "production",
            order.status.in_(("paid", "review_required")),
            order.provider_transaction_id.is_not(None),
        )
    else:
        posted_at, amount = ServiceReceipt.received_at, ServiceReceipt.amount_vnd
        confirmed = ()

    bucket = func.date_trunc(grain, func.timezone("Asia/Ho_Chi_Minh", posted_at))
    rows = db.execute(
        select(
            bucket.label("bucket"),
            func.sum(case((amount > 0, amount), else_=0)).label("gross"),
            func.sum(case((amount < 0, -amount), else_=0)).label("reversed"),
            func.sum(amount).label("net"),
            func.count().label("count"),
        )
        .where(
            ((posted_at >= start) & (posted_at < cutoff))
            | ((posted_at >= previous) & (posted_at < previous_cutoff))
        )
        .where(*confirmed)
        .group_by(bucket)
    ).all()
    totals = {
        "current": {"gross": 0, "reversed": 0, "net": 0, "count": 0},
        "previous": {"gross": 0, "reversed": 0, "net": 0, "count": 0},
    }
    series_values = {}
    for row in rows:
        local = row.bucket.replace(tzinfo=HCM)
        period = "current" if local >= start else "previous"
        for key in ("gross", "reversed", "net", "count"):
            totals[period][key] += int(getattr(row, key))
        if period == "current":
            series_values[local] = {
                key: int(getattr(row, key))
                for key in ("gross", "reversed", "net", "count")
            }
    points = []
    cursor = start
    while cursor < end:
        observed = cursor < cutoff
        points.append(
            {
                "at": cursor,
                "observed": observed,
                **series_values.get(
                    cursor, {"gross": 0, "reversed": 0, "net": 0, "count": 0}
                ),
            }
        )
        cursor = (
            shift_month(cursor, 1)
            if grain == "month"
            else cursor + timedelta(hours=1)
            if grain == "hour"
            else cursor + timedelta(days=1)
        )
    accounts = db.execute(
        select(m.User.role, m.User.active, func.count()).group_by(
            m.User.role, m.User.active
        )
    ).all()
    employee_total = sum(n for role, _, n in accounts if role == "employee")
    owner_total = sum(n for role, _, n in accounts if role == "owner")
    active_accounts = sum(
        n for role, active, n in accounts if role in ("employee", "owner") and active
    )
    return {
        "mode": mode,
        "timezone": "Asia/Ho_Chi_Minh",
        "generated_at": now,
        "start": start,
        "end_exclusive": end,
        "cutoff": cutoff,
        "previous_start": previous,
        "previous_end_exclusive": previous_cutoff,
        "partial": start <= now < end,
        "future": now < start,
        "grain": grain,
        "metrics": {
            key: change(totals["current"][key], totals["previous"][key])
            for key in ("gross", "reversed", "net", "count")
        },
        "points": points,
        "accounts": {
            "users": employee_total + owner_total,
            "employees": employee_total,
            "owners": owner_total,
            "active": active_accounts,
        },
        "scope": "sepay_production"
        if source == "sepay"
        else "platform_service_receipts",
        "refresh_seconds": 15,
    }
