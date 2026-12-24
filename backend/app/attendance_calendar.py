"""Calendar views are projections; manual additions always remain pending review."""

import base64
from collections import defaultdict
from datetime import date, datetime, time, timedelta
from fastapi import APIRouter, Depends, HTTPException, Query
from pydantic import Field
from sqlalchemy import select, func
from . import models as m, services as svc
from .security import owner, actor, own_employee
from .db import get_db
from .attendance import (
    Correction,
    HCM,
    daily_segments,
    correction_dict,
    seconds,
    create_for_employee,
)
from .employee_xlsx import workbook_bytes
from .private_files import decode
from .schemas import Schema

router = APIRouter(prefix="/api/v1/attendance-calendar")


def bounds(day):
    if day.weekday() != 0:
        raise HTTPException(422, "Chọn ngày thứ Hai đầu tuần.")
    return datetime.combine(day, time.min, HCM), datetime.combine(
        day + timedelta(days=7), time.min, HCM
    )


def scheduled_cells(db, branch_id, employee_ids, start, end, records, actual):
    assignments = db.execute(
        select(m.ActiveAssignment, m.Assignment.shift_id)
        .join(m.Assignment, m.Assignment.id == m.ActiveAssignment.assignment_id)
        .where(
            m.ActiveAssignment.branch_id == branch_id,
            m.ActiveAssignment.employee_id.in_(employee_ids),
            m.ActiveAssignment.start_at < end,
            m.ActiveAssignment.end_at > start,
        )
        .order_by(m.ActiveAssignment.start_at, m.ActiveAssignment.assignment_id)
    ).all()
    sessions = defaultdict(list)
    for session, shift_id in db.execute(
        select(m.AttendanceSession, m.Assignment.shift_id)
        .join(m.Assignment, m.Assignment.id == m.AttendanceSession.assignment_id)
        .where(
            m.AttendanceSession.branch_id == branch_id,
            m.AttendanceSession.employee_id.in_(employee_ids),
            m.Assignment.shift_id.in_({shift_id for _, shift_id in assignments}),
        )
        .order_by(m.AttendanceSession.start_at.desc(), m.AttendanceSession.id)
    ):
        sessions[session.employee_id, shift_id].append(session)
    planned = dict(db.execute(
        select(m.CheckoutPlan.session_id, m.CheckoutPlan.end_at)
        .where(m.CheckoutPlan.session_id.in_([s.id for rows in sessions.values() for s in rows]))
        .order_by(m.CheckoutPlan.version)
    ).all()) if sessions else {}
    approved_leave = defaultdict(list)
    for leave in db.scalars(
        select(m.LeaveRequest).where(
            m.LeaveRequest.branch_id == branch_id,
            m.LeaveRequest.employee_id.in_(employee_ids),
            m.LeaveRequest.status == "approved",
            m.LeaveRequest.start_at < end,
            m.LeaveRequest.end_at > start,
        )
    ):
        approved_leave[leave.employee_id].append(leave)
    corrections = {record.id: record for record in records}
    manual = defaultdict(list)
    for record in records:
        if record.details.get("shift_id") and record.status in ("approved", "pending"):
            manual[record.employee_id, record.details["shift_id"]].append(record)
    now = m.now()
    grouped = defaultdict(list)
    for assignment, shift_id in assignments:
        key = (assignment.employee_id, shift_id)
        session = next(iter(sessions[key]), None)
        expected_end = planned.get(session.id, assignment.end_at) if session else assignment.end_at
        session_fix = corrections.get(session.correction_id) if session else None
        fixes = [*manual[key]]
        if session_fix and session_fix.status in ("pending", "approved"):
            fixes.append(session_fix)
        fix = max(
            fixes,
            key=lambda row: (row.status == "approved", row.created_at, row.id),
            default=None,
        )
        if fix and fix.status == "pending":
            status = "pending"
        elif fix and fix.status == "approved":
            span = actual[fix.id]
            status = (
                "off-time"
                if span.start_at > assignment.start_at
                or span.end_at < expected_end
                else "on-time"
            )
        elif session and session.status == "abandoned":
            status = "missed"
        elif session:
            status = (
                "off-time"
                if session.start_at > assignment.start_at
                or (session.end_at and session.end_at < expected_end)
                else "checked-in"
            )
        elif any(
            leave.start_at <= assignment.start_at and leave.end_at >= assignment.end_at
            for leave in approved_leave[assignment.employee_id]
        ):
            status = "leave"
        elif now >= assignment.end_at:
            status = "missed"
        else:
            status = "not-due" if now < assignment.start_at else "awaiting"
        grouped[assignment.employee_id].append(
            {
                "id": assignment.assignment_id,
                "start_at": assignment.start_at,
                "end_at": expected_end,
                "status": status,
                "record_id": fix.id if fix else None,
            }
        )
    return grouped


def own_additions(db, user, records):
    # Older calendar submissions store their author only in the first decision.
    ids = [
        r.id
        for r in records
        if "forgot_in" in r.details and not r.details.get("replaces_work")
    ]
    if user.role != "owner" or not ids:
        return set()
    return set(
        db.scalars(
            select(m.WorkDecision.correction_id).where(
                m.WorkDecision.correction_id.in_(ids),
                m.WorkDecision.actor_id == user.id,
                m.WorkDecision.action == "requested",
                m.WorkDecision.version == 1,
            )
        )
    )


def calendar_data(db, user, week, q="", department_id="", page=1, page_size=20):
    start, end = bounds(week)
    stmt = select(m.Employee).where(
        m.Employee.branch_id == user.branch_id, m.Employee.active.is_(True)
    )
    if user.role != "owner":
        stmt = stmt.where(m.Employee.id == own_employee(db, user).id)
    if q:
        stmt = stmt.where(
            m.Employee.name.icontains(q, autoescape=True)
            | m.Employee.code.icontains(q, autoescape=True)
        )
    if department_id:
        stmt = stmt.where(m.Employee.department_id == department_id)
    total = db.scalar(select(func.count()).select_from(stmt.subquery()))
    employees = db.scalars(
        stmt.order_by(m.Employee.name, m.Employee.id)
        .offset((page - 1) * page_size)
        .limit(page_size)
    ).all()
    ids = [e.id for e in employees]
    approved = db.scalars(
        select(m.ApprovedWork).where(
            m.ApprovedWork.replaced_by.is_(None),
            m.ApprovedWork.branch_id == user.branch_id,
            m.ApprovedWork.employee_id.in_(ids),
            m.ApprovedWork.start_at < end,
            m.ApprovedWork.end_at > start,
        )
    ).all()
    actual = {work.correction_id: work for work in approved}
    records = db.scalars(
        select(m.WorkCorrection).where(
            m.WorkCorrection.branch_id == user.branch_id,
            m.WorkCorrection.employee_id.in_(ids),
            (m.WorkCorrection.id.in_(actual.keys()))
            | (
                (m.WorkCorrection.status != "approved")
                & (m.WorkCorrection.start_at < end)
                & (m.WorkCorrection.end_at > start)
            ),
        )
    ).all()
    records = [r for r in records if not r.details.get("withdrawn")]
    mine = own_additions(db, user, records)
    planned = scheduled_cells(db, user.branch_id, ids, start, end, records, actual)
    grouped = {}
    for row in approved:
        for day, day_seconds in daily_segments(row):
            if week <= day < week + timedelta(days=7):
                grouped[(row.employee_id, day.isoformat())] = (
                    grouped.get((row.employee_id, day.isoformat()), 0) + day_seconds
                )
    items = []
    for emp in employees:
        days = []
        for index in range(7):
            day = week + timedelta(days=index)
            ds = datetime.combine(day, time.min, HCM)
            de = ds + timedelta(days=1)
            cells = [
                {
                    **correction_dict(db, r),
                    "start_at": span.start_at,
                    "end_at": span.end_at,
                    "seconds": seconds(
                        span.start_at, span.end_at, span.break_start, span.break_end
                    ),
                    "flags": {
                        "forgot_in": r.details.get("forgot_in", False),
                        "forgot_out": r.details.get("forgot_out", False),
                    },
                    "shift_id": r.details.get("shift_id"),
                    "editable": user.role == "owner"
                    and r.status == "pending"
                    and r.id in mine,
                    "managed": r.id in mine,
                    "shift_label": r.details.get("shift_label"),
                    "revisions": r.details.get("revisions", []),
                    "has_image": bool(r.details.get("image")),
                }
                for r in records
                if r.employee_id == emp.id
                for span in [actual.get(r.id, r)]
                if span.start_at < de and span.end_at > ds
            ]
            days.append(
                {
                    "day": day.isoformat(),
                    "seconds": grouped.get((emp.id, day.isoformat()), 0),
                    "records": cells,
                    "shifts": [
                        cell
                        for cell in planned[emp.id]
                        if cell["start_at"] < de and cell["end_at"] > ds
                    ],
                }
            )
        items.append(
            {
                "id": emp.id,
                "name": emp.name,
                "code": emp.code,
                "department_id": emp.department_id,
                "days": days,
                "seconds": sum(x["seconds"] for x in days),
            }
        )
    return {"week": week.isoformat(), "items": items, "total": total}


@router.get("")
def calendar(
    week: date,
    q: str = Query("", max_length=120),
    department_id: str = "",
    page: int = Query(1, ge=1),
    page_size: int = Query(20, ge=1, le=100),
    user=Depends(actor),
    db=Depends(get_db),
):
    return calendar_data(db, user, week, q, department_id, page, page_size)


class Addition(Correction):
    employee_id: str
    week: date
    shift_id: str | None = None
    overtime_requested: bool = False
    forgot_in: bool = False
    forgot_out: bool = False
    image_base64: str | None = Field(default=None, max_length=410000)
    text_limits = {"image_base64": 410000}


@router.post("", status_code=201)
def add(data: Addition, user=Depends(actor), db=Depends(get_db)):
    svc.lock_branch(db, user)
    emp = svc.scoped(db, m.Employee, data.employee_id, user.branch_id)
    if user.role != "owner" and emp.id != own_employee(db, user).id:
        raise HTTPException(404, "Không tìm thấy nhân viên.")
    start, end = bounds(data.week)
    if not start <= data.start_at < end:
        raise HTTPException(422, "Ngày bổ sung không thuộc tuần đang chọn.")
    shift = None
    if data.shift_id:
        shift = db.get(m.Shift, data.shift_id)
        period = db.get(m.Period, shift.period_id) if shift else None
        if not shift or period.branch_id != user.branch_id:
            raise HTTPException(404, "Không tìm thấy ca trong cơ sở.")
        if (
            shift.start_at.astimezone(HCM).date()
            != data.start_at.astimezone(HCM).date()
        ):
            raise HTTPException(422, "Ca không thuộc ngày bổ sung.")
    photo = None
    if data.image_base64:
        raw, mime = decode(data.image_base64, True)
        photo = {"mime": mime, "base64": base64.b64encode(raw).decode()}
    payload = Correction(**{key: getattr(data, key) for key in Correction.model_fields})
    result = create_for_employee(db, user, emp, payload)
    row = db.get(m.WorkCorrection, result["id"])
    row.details = {
        "shift_label": shift.label if shift else "Ca phát sinh",
        "overtime_requested": data.overtime_requested,
        "forgot_in": data.forgot_in,
        "forgot_out": data.forgot_out,
        "shift_id": data.shift_id,
        "image": photo,
    }
    return result


class Batch(Addition):
    others: list[str] = Field(min_length=1, max_length=49)


@router.post("/batch", status_code=201)
def batch(data: Batch, user=Depends(owner), db=Depends(get_db)):
    ids = [data.employee_id, *data.others]
    if len(set(ids)) != len(ids):
        raise HTTPException(422, "Nhân viên bị trùng.")
    return [
        add(data.model_copy(update={"employee_id": eid}), user, db)["id"] for eid in ids
    ]


class Revision(Addition):
    version: int = Field(ge=1)


class Withdrawal(Schema):
    version: int = Field(ge=1)
    reason: str = Field(min_length=1, max_length=1000)


def withdraw(db, user, cid, data):
    from .approval_workflows import gate_decision
    from .payroll import ensure_open

    svc.lock_branch(db, user)
    row = svc.scoped(db, m.WorkCorrection, cid, user.branch_id)
    if cid not in own_additions(db, user, [row]):
        raise HTTPException(404, "Không tìm thấy công bổ sung của bạn.")
    svc.expected(row.version, data.version)
    if row.status != "pending":
        raise HTTPException(409, "Công đã xử lý, không thể thay đổi.")
    ensure_open(db, row.employee_id, row.start_at, row.end_at)
    gate_decision(db, user, row, "attendance", "cancel", data.reason)
    row.status = "cancelled"
    row.version += 1
    row.details = {**row.details, "withdrawn": True}
    db.add(
        m.WorkDecision(
            correction_id=cid,
            actor_id=user.id,
            action="cancel",
            reason=data.reason,
            version=row.version,
        )
    )
    svc.audit(db, user, "attendance.correction.cancel", cid)
    db.flush()
    return row


@router.post("/{cid}/remove")
def remove(cid: str, data: Withdrawal, user=Depends(owner), db=Depends(get_db)):
    return {"id": withdraw(db, user, cid, data).id}


@router.post("/{cid}/revise")
def revise(cid: str, data: Revision, user=Depends(owner), db=Depends(get_db)):
    old = withdraw(db, user, cid, data)
    if (
        data.employee_id != old.employee_id
        or data.shift_id != old.details.get("shift_id")
        or data.start_at.astimezone(HCM).date() != old.start_at.astimezone(HCM).date()
        or data.break_start != old.break_start
        or data.break_end != old.break_end
    ):
        raise HTTPException(422, "Không thể đổi nhân viên, ngày, ca hoặc giờ nghỉ.")
    result = add(data, user, db)
    new = db.get(m.WorkCorrection, result["id"])
    new.details = {
        **new.details,
        "image": new.details["image"] or old.details.get("image"),
        "revisions": [
            *old.details.get("revisions", []),
            {
                "id": old.id,
                "start_at": old.start_at.isoformat(),
                "end_at": old.end_at.isoformat(),
                "reason": old.reason,
                "created_at": old.created_at.isoformat(),
                "actor": user.name,
            },
        ],
    }
    svc.audit(db, user, "attendance.correction.revise", new.id)
    return result


@router.get("/{cid}/image")
def evidence(cid: str, user=Depends(actor), db=Depends(get_db)):
    row = svc.scoped(db, m.WorkCorrection, cid, user.branch_id)
    if user.role != "owner" and row.employee_id != own_employee(db, user).id:
        raise HTTPException(404, "Không tìm thấy công.")
    raw = row.details.get("image")
    if not raw:
        raise HTTPException(404, "Không có ảnh chứng từ.")
    return {"image": raw}


@router.get("/export/xlsx")
def export(
    week: date,
    q: str = Query("", max_length=120),
    department_id: str = "",
    user=Depends(owner),
    db=Depends(get_db),
):
    first = calendar_data(db, user, week, q, department_id, 1, 100)
    items = first["items"]
    for page in range(2, (first["total"] + 99) // 100 + 1):
        items.extend(
            calendar_data(db, user, week, q, department_id, page, 100)["items"]
        )
    headers = (
        ["Mã nhân viên", "Nhân viên"]
        + [(week + timedelta(days=i)).strftime("%d/%m/%Y") for i in range(7)]
        + ["Tổng giờ đã duyệt"]
    )
    records = [
        [x["code"], x["name"]]
        + [round(d["seconds"] / 3600, 2) for d in x["days"]]
        + [round(x["seconds"] / 3600, 2)]
        for x in items
    ]
    svc.audit(db, user, "attendance.calendar.export", user.branch_id)
    return {
        "filename": f"KHub-cham-cong-{week}.xlsx",
        "file_base64": base64.b64encode(
            workbook_bytes(headers, records, [("Bảng công tuần", headers, records)])
        ).decode(),
    }
