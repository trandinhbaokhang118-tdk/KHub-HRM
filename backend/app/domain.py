from datetime import datetime, timedelta, time
from zoneinfo import ZoneInfo
from collections import defaultdict

TZ = ZoneInfo("Asia/Ho_Chi_Minh")
AVAILABILITY_REASON = "Không rảnh toàn bộ ca"


def dt(value):
    return datetime.fromisoformat(value) if isinstance(value, str) else value


def minutes(start, end):
    return int((dt(end) - dt(start)).total_seconds() // 60)


def overlap(a, b):
    return dt(a["start_at"]) < dt(b["end_at"]) and dt(b["start_at"]) < dt(a["end_at"])


def compatible(a, b, rest):
    if overlap(a, b):
        return False
    earlier, later = (a, b) if dt(a["start_at"]) <= dt(b["start_at"]) else (b, a)
    return minutes(earlier["end_at"], later["start_at"]) >= rest


def covered(intervals, shift):
    cursor = dt(shift["start_at"])
    for interval in sorted(intervals, key=lambda x: dt(x["start_at"])):
        start, end = dt(interval["start_at"]), dt(interval["end_at"])
        if end <= cursor:
            continue
        if start > cursor:
            break
        cursor = max(cursor, end)
        if cursor >= dt(shift["end_at"]):
            return True
    return False


def buckets(shift, weekly=False):
    start, end = dt(shift["start_at"]), dt(shift["end_at"])
    result = {}
    cursor = start.astimezone(TZ)
    while cursor < end:
        day = cursor.date()
        next_day = datetime.combine(day + timedelta(days=1), time(), TZ)
        limit = min(end, next_day)
        key = (
            (day - timedelta(days=day.weekday())).isoformat()
            if weekly
            else day.isoformat()
        )
        result[key] = result.get(key, 0) + minutes(cursor, limit)
        cursor = limit
    return result


def eligibility(emp, shift, req):
    reasons = []
    if not emp["active"]:
        reasons.append("Nhân viên đã ngừng làm việc")
    if not covered(emp["availability"], shift):
        reasons.append(AVAILABILITY_REASON)
    if any(overlap(leave, shift) for leave in emp.get("leave", [])):
        reasons.append("Đã duyệt nghỉ phép trong ca")
    if req.get("position_id") and emp.get("position_id") != req["position_id"]:
        reasons.append("Chưa đúng chức vụ yêu cầu")
    if any(emp["skills"].get(k, 0) < level for k, level in req["skills"].items()):
        reasons.append("Chưa đủ kỹ năng yêu cầu")
    return reasons


def validate(snapshot, assignments, full=False):
    employees = {e["id"]: e for e in snapshot["employees"]}
    reqs = {r["id"]: (s, r) for s in snapshot["shifts"] for r in s["requirements"]}
    errors, counts, per_employee, seen = [], defaultdict(int), defaultdict(list), set()
    for item in assignments:
        eid, rid = item["employee_id"], item["requirement_id"]
        if eid not in employees or rid not in reqs:
            errors.append(
                {"rule": "scope", "message": "Nhân viên hoặc vị trí không hợp lệ."}
            )
            continue
        shift, req = reqs[rid]
        if item.get("shift_id", shift["id"]) != shift["id"]:
            errors.append({"rule": "requirement", "message": "Vị trí không thuộc ca."})
        key = (eid, shift["id"])
        if key in seen:
            errors.append(
                {
                    "rule": "duplicate",
                    "message": "Một người không nhận hai vị trí trong cùng ca.",
                }
            )
        seen.add(key)
        for reason in eligibility(employees[eid], shift, req):
            errors.append(
                {
                    "rule": "eligibility",
                    "employee_id": eid,
                    "shift_id": shift["id"],
                    "message": reason,
                }
            )
        counts[rid] += 1
        per_employee[eid].append(shift)
    for base in snapshot.get("base", []):
        if base["employee_id"] in employees:
            per_employee[base["employee_id"]].append(base)
    for eid, allocated in per_employee.items():
        for i, a in enumerate(allocated):
            for b in allocated[i + 1 :]:
                if not compatible(a, b, snapshot["rest_minutes"]):
                    errors.append(
                        {
                            "rule": "overlap_rest",
                            "employee_id": eid,
                            "message": "Trùng ca hoặc không đủ thời gian nghỉ.",
                        }
                    )
        days, weeks = defaultdict(int), defaultdict(int)
        for shift in allocated:
            for key, value in buckets(shift).items():
                days[key] += value
            for key, value in buckets(shift, True).items():
                weeks[key] += value
        if any(v > snapshot["daily_minutes"] for v in days.values()):
            errors.append(
                {
                    "rule": "daily_limit",
                    "employee_id": eid,
                    "message": "Vượt giới hạn giờ ngày.",
                }
            )
        if any(v > employees[eid]["weekly_minutes"] for v in weeks.values()):
            errors.append(
                {
                    "rule": "weekly_limit",
                    "employee_id": eid,
                    "message": "Vượt giới hạn giờ tuần.",
                }
            )
    shortage = []
    for rid, (shift, req) in reqs.items():
        if counts[rid] > req["headcount"]:
            errors.append(
                {
                    "rule": "overstaff",
                    "message": "Số người vượt nhu cầu vị trí.",
                    "shift_id": shift["id"],
                }
            )
        missing = max(0, req["headcount"] - counts[rid])
        if missing:
            shortage.append(
                {
                    "shift_id": shift["id"],
                    "requirement_id": rid,
                    "label": req["label"],
                    "missing": missing,
                }
            )
    if full and shortage:
        errors.append({"rule": "coverage", "message": "Lịch chưa đủ người để công bố."})
    return {
        "valid": not errors,
        "violations": errors,
        "shortage": shortage,
        "assigned": len(assignments),
        "required": sum(r["headcount"] for _, r in reqs.values()),
    }
