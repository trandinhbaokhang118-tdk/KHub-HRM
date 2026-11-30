"""Calendar views are projections; manual additions always remain pending review."""

import base64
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
    create_for_employee,
)
from .employee_xlsx import workbook_bytes
from .private_files import decode

router = APIRouter(prefix="/api/v1/attendance-calendar")


def bounds(day):
    if day.weekday() != 0:
        raise HTTPException(422, "Chọn ngày thứ Hai đầu tuần.")
    return datetime.combine(day, time.min, HCM), datetime.combine(
        day + timedelta(days=7), time.min, HCM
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
    records = db.scalars(
        select(m.WorkCorrection).where(
            m.WorkCorrection.branch_id == user.branch_id,
            m.WorkCorrection.employee_id.in_(ids),
            m.WorkCorrection.start_at < end,
            m.WorkCorrection.end_at > start,
        )
    ).all()
    approved = db.scalars(
        select(m.ApprovedWork).where(
            m.ApprovedWork.branch_id == user.branch_id,
            m.ApprovedWork.employee_id.in_(ids),
            m.ApprovedWork.start_at < end,
            m.ApprovedWork.end_at > start,
        )
    ).all()
    grouped = {}
    for row in approved:
        for day, seconds in daily_segments(row):
            if week <= day < week + timedelta(days=7):
                grouped[(row.employee_id, day.isoformat())] = (
                    grouped.get((row.employee_id, day.isoformat()), 0) + seconds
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
                    "flags": {
                        "forgot_in": r.details.get("forgot_in", False),
                        "forgot_out": r.details.get("forgot_out", False),
                    },
                    "shift_id": r.details.get("shift_id"),
                    "has_image": bool(r.details.get("image")),
                }
                for r in records
                if r.employee_id == emp.id and r.start_at < de and r.end_at > ds
            ]
            days.append(
                {
                    "day": day.isoformat(),
                    "seconds": grouped.get((emp.id, day.isoformat()), 0),
                    "records": cells,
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
        "forgot_in": data.forgot_in,
        "forgot_out": data.forgot_out,
        "shift_id": data.shift_id,
        "image": photo,
    }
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
