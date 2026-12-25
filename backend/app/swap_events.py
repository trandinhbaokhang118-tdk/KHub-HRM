"""Post-commit invalidations only. Clients reload data through authorized APIs."""

from fastapi import APIRouter, Depends, HTTPException
from fastapi.responses import StreamingResponse
from sqlalchemy import event, func, select

from . import models as m
from .analytics_events import AnalyticsFeed, feed as admin_feed
from .db import get_db
from .security import actor, is_manager

router = APIRouter(prefix="/api/v1/swap-requests")


class SwapFeed(AnalyticsFeed):
    channel = "khub_swaps"

    def decode(self, payload):
        parts = payload.split(":")
        if len(parts) == 3 and parts[0] == "shift-request" and all(parts):
            return "shift-request", {("access-owner", parts[1]), ("access-user", parts[2])}
        if len(parts) == 3 and parts[0] == "checkout" and all(parts):
            return "checkout", {("access-owner", parts[1]), ("access-user", parts[2])}
        if len(parts) == 3 and parts[0] == "access" and parts[1]:
            recipients = {("access-owner", parts[1])}
            if parts[2]:
                recipients.add(("access-user", parts[2]))
            return "access", recipients
        if len(parts) == 2 and parts[0] in {"draft", "published"} and parts[1]:
            return parts[0], {(parts[0], parts[1])}
        if len(parts) != 3 or not all(parts):
            return None
        branch, sender, recipient = parts
        return "swap", {(branch, None), (branch, sender), (branch, recipient)}


feed = SwapFeed()


@event.listens_for(m.ShiftRequest, "after_insert")
@event.listens_for(m.ShiftRequest, "after_update")
def notify_shift_request(mapper, connection, item):
    user_id = connection.scalar(
        select(m.Employee.user_id).where(m.Employee.id == item.employee_id)
    )
    if user_id:
        payload = f"shift-request:{item.branch_id}:{user_id}"
        connection.execute(select(func.pg_notify(feed.channel, payload)))


@event.listens_for(m.AttendanceSession, "after_insert")
@event.listens_for(m.AttendanceSession, "after_update")
def notify_open_session(mapper, connection, item):
    payload = f"checkout:{item.branch_id}:{item.user_id}"
    connection.execute(select(func.pg_notify(feed.channel, payload)))


@event.listens_for(m.BranchManagement, "after_update")
@event.listens_for(m.BranchManagement, "after_insert")
def notify_management(mapper, connection, item):
    payload = f"access:{item.branch_id}:{item.user_id}"
    connection.execute(select(func.pg_notify(feed.channel, payload)))


@event.listens_for(m.BranchAccessEvent, "after_insert")
def notify_access(mapper, connection, item):
    # Both admin and owner writes append an audit event in the same transaction.
    connection.execute(select(func.pg_notify(admin_feed.channel, "access")))
    if item.entity_kind == "grant":
        users = [item.snapshot["user_id"]]
    else:
        users = connection.scalars(
            select(m.BranchAccessGrant.user_id).where(
                m.BranchAccessGrant.branch_id == item.branch_id,
                m.BranchAccessGrant.role_id == item.entity_id,
                m.BranchAccessGrant.active.is_(True),
            )
        ).all()
    for uid in set(users) or {""}:
        payload = f"access:{item.branch_id}:{uid}"
        connection.execute(select(func.pg_notify(feed.channel, payload)))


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
    if not scopes and not user._access_permissions:
        raise HTTPException(403, "Tài khoản chưa được liên kết hồ sơ nhân viên.")
    # Include the whole branch: people losing their last shift must refresh too.
    scopes.add(("published", user.branch_id))
    if user.role == "owner":
        scopes.add(("access-owner", user.branch_id))
    else:
        scopes.add(("access-user", user.id))
    audience = frozenset(scopes)
    expires = min(user._token_exp, m.now().timestamp() + 120)
    db.close()
    return StreamingResponse(
        feed.events(expires, audience),
        media_type="text/event-stream",
        headers={"X-Accel-Buffering": "no"},
    )
