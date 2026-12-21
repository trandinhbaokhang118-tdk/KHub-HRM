"""Post-commit invalidations only. Clients reload data through authorized APIs."""

from fastapi import APIRouter, Depends, HTTPException
from fastapi.responses import StreamingResponse
from sqlalchemy import event, func, select

from . import models as m
from .analytics_events import AnalyticsFeed
from .db import get_db
from .security import actor, is_manager

router = APIRouter(prefix="/api/v1/swap-requests")


class SwapFeed(AnalyticsFeed):
    channel = "khub_swaps"

    def decode(self, payload):
        parts = payload.split(":")
        if len(parts) == 2 and parts[0] in {"draft", "published"} and parts[1]:
            return parts[0], {(parts[0], parts[1])}
        if len(parts) != 3 or not all(parts):
            return None
        branch, sender, recipient = parts
        return "swap", {(branch, None), (branch, sender), (branch, recipient)}


feed = SwapFeed()


@event.listens_for(m.Swap, "after_insert")
@event.listens_for(m.Swap, "after_update")
def notify_swap(mapper, connection, item):
    # PostgreSQL publishes only after commit and coalesces duplicates in one transaction.
    audience = ":".join((item.branch_id, item.requester_id, item.recipient_id))
    connection.execute(select(func.pg_notify(feed.channel, audience)))


@event.listens_for(m.Schedule, "after_insert")
@event.listens_for(m.Schedule, "after_update")
def notify_schedule(mapper, connection, item):
    if item.state not in {"draft", "published"}:
        return
    branch = connection.scalar(
        select(m.Period.branch_id).where(m.Period.id == item.period_id)
    )
    if branch:
        connection.execute(select(func.pg_notify(feed.channel, f"{item.state}:{branch}")))


@router.get("/events")
def updates(user=Depends(actor), db=Depends(get_db)):
    scopes = set()
    if is_manager(user):
        scopes.add((user.branch_id, None))
    else:
        emp = db.scalar(
            select(m.Employee.id).where(
                m.Employee.user_id == user.id, m.Employee.branch_id == user.branch_id
            )
        )
        if emp:
            scopes.add((user.branch_id, emp))
    if user.role == "owner" or "schedule.read" in user._access_permissions:
        scopes.add(("draft", user.branch_id))
    if not scopes:
        raise HTTPException(403, "Tài khoản chưa được liên kết hồ sơ nhân viên.")
    # Include the whole branch: people losing their last shift must refresh too.
    scopes.add(("published", user.branch_id))
    audience = frozenset(scopes)
    expires = min(user._token_exp, m.now().timestamp() + 120)
    db.close()
    return StreamingResponse(
        feed.events(expires, audience),
        media_type="text/event-stream",
        headers={"X-Accel-Buffering": "no"},
    )
