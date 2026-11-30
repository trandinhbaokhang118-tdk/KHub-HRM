"""Offline evaluator using minute occupancy; deliberately does not import app/domain/solver."""

from collections import Counter, defaultdict
from datetime import datetime, timedelta
from zoneinfo import ZoneInfo


def evaluate(snapshot, assignments):
    employees = {e["id"]: e for e in snapshot["employees"]}
    reqs = {r["id"]: (s, r) for s in snapshot["shifts"] for r in s["requirements"]}
    errors = []
    counts = Counter()
    seen = set()
    allocated = defaultdict(list)
    parse = (
        lambda value: datetime.fromisoformat(value) if isinstance(value, str) else value
    )
    for a in assignments:
        eid, rid = a["employee_id"], a["requirement_id"]
        if eid not in employees or rid not in reqs:
            errors.append("scope")
            continue
        s, r = reqs[rid]
        e = employees[eid]
        if a.get("shift_id", s["id"]) != s["id"]:
            errors.append("requirement")
        key = (eid, s["id"])
        if key in seen:
            errors.append("duplicate")
        seen.add(key)
        counts[rid] += 1
        if not e["active"]:
            errors.append("inactive")
        if any(
            e["skills"].get(skill, 0) < level for skill, level in r["skills"].items()
        ):
            errors.append("skill")
        start, end = parse(s["start_at"]), parse(s["end_at"])
        point = start
        intervals = [
            (parse(x["start_at"]), parse(x["end_at"])) for x in e["availability"]
        ]
        while point < end:
            if not any(
                lo <= point and point + timedelta(minutes=1) <= hi
                for lo, hi in intervals
            ):
                errors.append("availability")
                break
            point += timedelta(minutes=1)
        allocated[eid].append((start, end))
    for b in snapshot.get("base", []):
        if b["employee_id"] in employees:
            allocated[b["employee_id"]].append(
                (parse(b["start_at"]), parse(b["end_at"]))
            )
    tz = ZoneInfo("Asia/Ho_Chi_Minh")
    for eid, intervals in allocated.items():
        intervals.sort()
        for previous, current in zip(intervals, intervals[1:]):
            if (current[0] - previous[1]).total_seconds() < snapshot[
                "rest_minutes"
            ] * 60:
                errors.append("overlap/rest")
        daily = Counter()
        weekly = Counter()
        for start, end in intervals:
            point = start
            while point < end:
                day = point.astimezone(tz).date()
                daily[day] += 1
                weekly[day - timedelta(days=day.weekday())] += 1
                point += timedelta(minutes=1)
        if any(x > snapshot["daily_minutes"] for x in daily.values()):
            errors.append("daily cap")
        if any(x > employees[eid]["weekly_minutes"] for x in weekly.values()):
            errors.append("weekly cap")
    for rid, (_, r) in reqs.items():
        if counts[rid] > r["headcount"]:
            errors.append("overstaffing")
    pairs = {(a["employee_id"], a["requirement_id"]) for a in assignments}
    if any(
        (a["employee_id"], a["requirement_id"]) not in pairs
        for a in snapshot.get("locked", [])
    ):
        errors.append("locked")
    return {
        "valid": not errors,
        "violations": errors,
        "missing": sum(
            max(0, r["headcount"] - counts[rid]) for rid, (_, r) in reqs.items()
        ),
    }
