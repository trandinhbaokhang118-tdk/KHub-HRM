"""Published shifts by local start date. Device attendance is not approved payroll."""

from datetime import datetime, time, timedelta, timezone

from sqlalchemy import and_, select

from . import models as m, shift_presence


def roll_call(db, day, branch_id=None):
    a, s = m.ActiveAssignment, m.AttendanceSession
    start = datetime.combine(day, time.min, timezone(timedelta(hours=7)))
    latest = (
        select(s.id)
        .where(
            s.assignment_id == a.assignment_id,
            s.branch_id == a.branch_id,
            s.employee_id == a.employee_id,
        )
        .order_by(s.start_at.desc(), s.id.desc())
        .limit(1)
        .correlate(a)
        .scalar_subquery()
    )
    query = (
        select(
            a.branch_id,
            m.Shift.id.label("shift_id"),
            m.Shift.label,
            a.start_at,
            a.end_at,
            s.start_at.label("arrival"),
            s.end_at.label("departure"),
            s.status,
        )
        .select_from(a)
        .join(m.Assignment, m.Assignment.id == a.assignment_id)
        .join(m.Shift, m.Shift.id == m.Assignment.shift_id)
        .outerjoin(s, s.id == latest)
        .where(a.start_at >= start, a.start_at < start + timedelta(days=1))
        .order_by(a.start_at, m.Shift.id)
    )
    if branch_id is not None:
        query = (
            query.add_columns(m.Employee.name, m.Employee.code, s.user_id, m.ShiftPresence.data.label("presence"))
            .outerjoin(m.ShiftPresence, m.ShiftPresence.session_id == s.id)
            .join(
                m.Employee,
                and_(
                    m.Employee.id == a.employee_id, m.Employee.branch_id == a.branch_id
                ),
            )
            .where(a.branch_id == branch_id)
            .order_by(m.Employee.name)
        )
        now = m.now()
        policy_id = db.scalar(
            select(m.AttendancePolicy.id)
            .where(m.AttendancePolicy.branch_id == branch_id)
            .order_by(m.AttendancePolicy.version.desc())
            .limit(1)
        )
        windows = shift_presence.exemptions(db, branch_id, now)
        results = []
        for raw in db.execute(query).mappings():
            item = dict(raw)
            info = item.pop("presence")
            uid = item.pop("user_id")
            item["presence"] = (
                shift_presence.view(
                    info, now, windows.get(uid, []), item["end_at"], policy_id
                )
                if item["status"] == "open" and item["start_at"] <= now
                else None
            )
            results.append(item)
        return results

    groups = {}
    for row in db.execute(query):
        shifts = groups.setdefault(row.branch_id, {})
        shift = shifts.setdefault(
            row.shift_id,
            dict(
                label=row.label,
                start_at=row.start_at,
                end_at=row.end_at,
                open=0,
                pending_review=0,
                abandoned=0,
                waiting=0,
            ),
        )
        shift[row.status or "waiting"] += 1
    owners = db.execute(
        select(m.BranchOwnership.branch_id, m.User.name).join(
            m.User, m.User.id == m.BranchOwnership.user_id
        )
    )
    return {
        bid: {"owner": name, "shifts": list(groups.get(bid, {}).values())}
        for bid, name in {**dict.fromkeys(groups), **dict(owners.all())}.items()
    }
