"""Verified foreground samples. No coordinates or device clock used for dwell time."""

from datetime import datetime, time, timedelta, timezone
import math
import secrets

from sqlalchemy import select

from . import models as m


def distance_m(data, config):
    r = math.pi / 180
    a = (
        math.sin((data.latitude - config["latitude"]) * r / 2) ** 2
        + math.cos(data.latitude * r)
        * math.cos(config["latitude"] * r)
        * math.sin((data.longitude - config["longitude"]) * r / 2) ** 2
    )
    return 6371000 * 2 * math.atan2(math.sqrt(a), math.sqrt(max(0, 1 - a)))


def exemptions(db, bid, now, uid=None):
    local = now.astimezone(timezone(timedelta(hours=7)))
    req = m.StaffServiceRequest
    query = select(req.user_id, req.details).where(
        req.branch_id == bid,
        req.kind == "leave_workplace",
        req.status == "approved",
        req.details["day"].astext.in_(
            [local.date().isoformat(), (local.date() - timedelta(days=1)).isoformat()]
        ),
    )
    if uid is not None:
        query = query.where(req.user_id == uid)
    windows = {}
    for user, details in db.execute(query):
        try:
            start, end = [
                datetime.combine(
                    datetime.fromisoformat(details["day"]).date(),
                    time.fromisoformat(details[key]),
                    tzinfo=local.tzinfo,
                ).timestamp()
                for key in ("start_time", "end_time")
            ]
        except (ValueError, TypeError, KeyError):
            continue
        windows.setdefault(user, []).append((start, end))
    return windows


def initial(policy, login, now):
    interval = policy.config["presence_interval"] * 60
    return dict(
        policy=policy.id,
        login=login,
        state="inside",
        last=now.timestamp(),
        due=now.timestamp() + interval,
        alerted=False,
        since=None,
    )


def view(data, now, windows, end, policy_id):
    if not data or data["policy"] != policy_id or now >= end:
        return None
    t = now.timestamp()
    state = data["state"]
    if any(a <= t < b for a, b in windows):
        state = "excused"
    elif any(data["last"] < b <= t for a, b in windows) or t > data["due"] + 60:
        state = "lost"
    return dict(
        state=state,
        last_at=datetime.fromtimestamp(data["last"], timezone.utc),
        outside_since=datetime.fromtimestamp(data["since"], timezone.utc)
        if state == "outside"
        else None,
        alerted=state == "outside" and data["alerted"],
        returned_at=data.get("returned_at"),
    )


def sample(db, storage, record, employee, policy, now, gps, windows, end):
    prev = storage.data
    summary = view(prev, now, windows, end, policy.id)
    if not summary or summary["state"] == "excused":
        return summary
    t = now.timestamp()
    if t - prev["last"] < 5 and summary["state"] != "lost":
        return summary
    config = policy.config
    state = "lost"
    if (
        gps
        and -5 <= (now - gps.timestamp).total_seconds() <= 30
        and gps.accuracy <= config["accuracy_m"]
    ):
        distance = distance_m(gps, config)
        if distance <= config["radius_m"]:
            state = "inside"
        elif distance - gps.accuracy > config["radius_m"]:
            state = "outside"
    data = {**prev, "last": t, "state": state, "alerted": False, "since": None}
    interval = config["presence_interval"] * 60
    data["due"] = t + interval - secrets.randbelow(interval // 5 + 1)
    if state == "lost":
        data["due"] = t + 60
    if state == "inside" and summary["state"] == "outside":
        data["returned_at"] = now.isoformat()
    if state == "outside":
        continuing = summary["state"] == "outside"
        data["since"] = prev["since"] if continuing else t
        data["alerted"] = continuing and prev["alerted"]
        grace = config["outside_minutes"]
        remaining = data["since"] + grace * 60 - t
        data["due"] = t + min(60, max(10, remaining)) if remaining > 0 else t + 60
        if not continuing:
            db.add(
                m.Notification(
                    user_id=record.user_id,
                    message=f"Bạn đang ngoài phạm vi chấm công. Vui lòng quay lại hoặc xin phép ra ngoài. Thời gian cho phép {grace} phút.",
                    event_key=f"presence:staff:{record.id}:{t}",
                )
            )
        if remaining <= 0 and not data["alerted"]:
            ownership = db.get(m.BranchOwnership, record.branch_id)
            if ownership:
                db.add(
                    m.Notification(
                        user_id=ownership.user_id,
                        message=f"{employee.name} ({employee.code}) · Nhiều lần định vị ngoài phạm vi {config['radius_m']} m trong ít nhất {grace} phút. Kiểm tra Điểm danh nhân viên.",
                        event_key=f"presence:owner:{record.id}:{data['since']}",
                    )
                )
                data["alerted"] = True
    storage.data = data
    return view(data, now, windows, end, policy.id)
