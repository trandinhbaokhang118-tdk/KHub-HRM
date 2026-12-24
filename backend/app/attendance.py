"""Manual exceptions are explicitly separate from verified device check-in."""

from collections import defaultdict
from datetime import datetime, timedelta, timezone, date, time
from zoneinfo import ZoneInfo
from typing import Literal
from fastapi import APIRouter, Depends, HTTPException, Query
from pydantic import Field, model_validator
from sqlalchemy import select, func
from . import models as m, services as svc
from .db import get_db
from .schemas import Schema
from .security import actor, manager, own_employee, is_manager
from .authorization import employee_condition

router = APIRouter(prefix="/api/v1")
HCM = ZoneInfo("Asia/Ho_Chi_Minh")


class Correction(Schema):
    start_at: datetime
    end_at: datetime
    break_start: datetime | None = None
    break_end: datetime | None = None
    reason: str = Field(min_length=1, max_length=1000)

    @model_validator(mode="after")
    def interval(self):
        for field in ("start_at", "end_at", "break_start", "break_end"):
            value = getattr(self, field)
            if value:
                if value.tzinfo is None or value.utcoffset() is None:
                    raise ValueError("Thời gian phải có múi giờ.")
                if value.microsecond:
                    raise ValueError("Thời gian ghi nhận dùng giây nguyên.")
                setattr(self, field, value.astimezone(timezone.utc))
        if self.end_at <= self.start_at:
            raise ValueError("Giờ kết thúc phải sau giờ bắt đầu. Kiểm tra ngày và AM/PM.")
        if self.end_at - self.start_at > timedelta(hours=24):
            raise ValueError("Khoảng công vượt 24 giờ. Kiểm tra ngày kết thúc và AM/PM.")
        if self.end_at > m.now():
            raise ValueError("Chỉ đề nghị công đã xảy ra, không ghi công tương lai.")
        if bool(self.break_start) != bool(self.break_end):
            raise ValueError("Cần đủ giờ bắt đầu/kết thúc nghỉ không hưởng lương.")
        if self.break_start and not (
            self.start_at <= self.break_start < self.break_end <= self.end_at
            and self.break_end - self.break_start < self.end_at - self.start_at
        ):
            raise ValueError(
                "Khoảng nghỉ phải nằm trong công và không chiếm toàn bộ công."
            )
        return self


class CorrectionRequest(Correction):
    reason: str = Field(min_length=10, max_length=1000)


class Overtime(Schema):
    pay_type: Literal["percentage"] = "percentage"
    percent: int = Field(ge=1, le=1000, strict=True)
    taxable: bool = True


class Decision(Schema):
    overtime: Overtime | None = None
    approved_start_at: datetime | None = None
    approved_end_at: datetime | None = None
    version: int = Field(ge=1)
    reason: str = Field(min_length=1)
    text_limits = {"reason": None}


def seconds(start, end, break_start=None, break_end=None):
    return int(
        (end - start).total_seconds()
        - ((break_end - break_start).total_seconds() if break_start else 0)
    )


def access_employee(db, user, eid):
    emp = svc.scoped(db, m.Employee, eid, user.branch_id)
    if not is_manager(user) and own_employee(db, user).id != eid:
        raise HTTPException(404, "Không tìm thấy công.")
    return emp


def correction_dict(db, item):
    from .approval_workflows import progress

    device_session = db.scalar(
        select(m.AttendanceSession.id).where(
            m.AttendanceSession.correction_id == item.id
        )
    )
    emp = db.get(m.Employee, item.employee_id)
    events = db.scalars(
        select(m.WorkDecision)
        .where(m.WorkDecision.correction_id == item.id)
        .order_by(m.WorkDecision.version)
    ).all()
    approved = db.scalar(
        select(m.ApprovedWork).where(m.ApprovedWork.correction_id == item.id)
    )
    return dict(
        workflow=progress(db, "attendance", item),
        id=item.id,
        employee_id=emp.id,
        name=emp.name,
        department_id=emp.department_id,
        code=emp.code,
        start_at=item.start_at,
        end_at=item.end_at,
        break_start=item.break_start,
        break_end=item.break_end,
        seconds=seconds(item.start_at, item.end_at, item.break_start, item.break_end),
        reason=item.reason,
        status=item.status,
        version=item.version,
        overtime_requested=item.details.get("overtime_requested", False),
        overtime=approved.overtime if approved else None,
        source="device_session" if device_session else "manual_exception",
        created_at=item.created_at,
        history=[
            dict(
                action=x.action,
                reason=x.reason,
                actor=db.get(m.User, x.actor_id).name,
                created_at=x.created_at,
            )
            for x in events
        ],
    )


@router.get("/attendance/corrections")
def corrections(
    page: int = Query(1, ge=1),
    status: Literal["all", "pending", "approved", "rejected", "cancelled"] = "all",
    month: str | None = Query(default=None, pattern=r"^\d{4}-\d{2}$"),
    user=Depends(actor),
    db=Depends(get_db),
):
    stmt = select(m.WorkCorrection).where(m.WorkCorrection.branch_id == user.branch_id)
    from .authorization import employee_condition

    stmt = stmt.where(employee_condition(db, m.WorkCorrection.employee_id))
    if not is_manager(user):
        stmt = stmt.where(m.WorkCorrection.employee_id == own_employee(db, user).id)
    if status != "all":
        stmt = stmt.where(m.WorkCorrection.status == status)
    if month:
        start, end = month_bounds(month)
        stmt = stmt.where(
            m.WorkCorrection.start_at < end, m.WorkCorrection.end_at > start
        )
    total = db.scalar(select(func.count()).select_from(stmt.subquery()))
    return dict(
        items=[
            correction_dict(db, x)
            for x in db.scalars(
                stmt.order_by(m.WorkCorrection.created_at.desc(), m.WorkCorrection.id)
                .offset((page - 1) * 30)
                .limit(30)
            )
        ],
        total=total,
    )


@router.post("/attendance/corrections", status_code=201)
def create(data: CorrectionRequest, user=Depends(actor), db=Depends(get_db)):
    svc.lock_branch(db, user)
    emp = own_employee(db, user)
    return create_for_employee(db, user, emp, data)


def create_for_employee(db, user, emp, data, replacement=None):
    if not emp.active:
        raise HTTPException(403, "Hồ sơ nhân viên đã ngừng hoạt động.")
    from .payroll import ensure_open

    ensure_open(db, emp.id, data.start_at, data.end_at)
    # Reject overlap among outstanding/approved proposals; rejected/cancelled may be resubmitted.
    conflict = db.scalar(
        select(m.WorkCorrection.id).where(
            m.WorkCorrection.employee_id == emp.id,
            m.WorkCorrection.status == "pending",
            m.WorkCorrection.start_at < data.end_at,
            m.WorkCorrection.end_at > data.start_at,
        )
    )
    if conflict or db.scalar(
        select(m.ApprovedWork.id).where(
            m.ApprovedWork.employee_id == emp.id,
            m.ApprovedWork.replaced_by.is_(None),
            m.ApprovedWork.id != (replacement.id if replacement else None),
            m.ApprovedWork.start_at < data.end_at,
            m.ApprovedWork.end_at > data.start_at,
        )
    ):
        raise HTTPException(409, "Khoảng công trùng yêu cầu đang chờ hoặc đã duyệt.")
    item = m.WorkCorrection(
        branch_id=user.branch_id, employee_id=emp.id, **data.model_dump()
    )
    if replacement:
        prior = db.get(m.WorkCorrection, replacement.correction_id)
        item.details = {
            **prior.details,
            "replaces_work": replacement.id,
            "overtime_requested": bool(replacement.overtime),
        }
    db.add(item)
    db.flush()
    db.add(
        m.WorkDecision(
            correction_id=item.id,
            actor_id=user.id,
            action="requested",
            reason=data.reason,
            version=1,
        )
    )
    svc.audit(db, user, "attendance.correction.request", item.id)
    db.flush()
    from .approval_workflows import start_case

    start_case(db, user, item, "attendance")
    return correction_dict(db, item)


@router.post("/attendance/corrections/{cid}/{action}")
def decide(
    cid: str,
    action: Literal["approve", "reject", "cancel"],
    data: Decision,
    user=Depends(actor),
    db=Depends(get_db),
):
    svc.lock_branch(db, user)
    item = svc.scoped(db, m.WorkCorrection, cid, user.branch_id)
    emp = db.scalar(
        select(m.Employee).where(m.Employee.id == item.employee_id).with_for_update()
    )
    if action == "cancel":
        if emp.user_id != user.id:
            raise HTTPException(404, "Không tìm thấy yêu cầu.")
    elif not is_manager(user) or emp.user_id == user.id:
        raise HTTPException(403, "Cần người quản lý khác duyệt công.")
    svc.expected(item.version, data.version)
    if item.status != "pending":
        raise HTTPException(
            409, "Yêu cầu đã được xử lý; công đã duyệt không sửa trực tiếp."
        )
    if data.overtime:
        if action != "approve":
            raise HTTPException(422, "Chỉ phân loại tăng ca khi duyệt công.")
        from .approval_workflows import progress

        step = progress(db, "attendance", item)
        if step and step["step"] != step["total"]:
            raise HTTPException(422, "Phân loại tăng ca tại bước duyệt cuối.")
    approved_start, approved_end = item.start_at, item.end_at
    if data.approved_start_at is not None or data.approved_end_at is not None:
        from .owner_settings import values

        if (
            action != "approve"
            or not values(db, user.branch_id, "attendance")["allow_schedule_conversion"]
        ):
            raise HTTPException(422, "Cơ sở chưa cho phép quy đổi qua duyệt ngoại lệ.")
        if (
            not data.approved_start_at
            or not data.approved_end_at
            or len(data.reason.strip()) < 10
        ):
            raise HTTPException(
                422, "Nhập đủ khoảng giờ được duyệt và giải trình ít nhất 10 ký tự."
            )
        try:
            converted = Correction(
                start_at=data.approved_start_at,
                end_at=data.approved_end_at,
                break_start=item.break_start,
                break_end=item.break_end,
                reason=data.reason[:1000],
            )
        except ValueError:
            raise HTTPException(
                422,
                "Khoảng giờ quy đổi không hợp lệ hoặc thời gian nghỉ nằm ngoài khoảng công.",
            ) from None
        if (
            abs((converted.start_at - item.start_at).total_seconds()) > 86400
            or abs((converted.end_at - item.end_at).total_seconds()) > 86400
        ):
            raise HTTPException(
                422,
                "Khoảng giờ quy đổi chỉ được điều chỉnh trong 24 giờ quanh đề nghị gốc.",
            )
        from .approval_workflows import progress

        step = progress(db, "attendance", item)
        if step and step["step"] != step["total"]:
            raise HTTPException(422, "Quy đổi giờ chỉ thực hiện tại bước duyệt cuối.")
        approved_start, approved_end = converted.start_at, converted.end_at
    if action == "approve":
        from .owner_settings import review_limits

        review_limits(db, user, emp, item)
        from .payroll import ensure_open

        ensure_open(db, emp.id, item.start_at, item.end_at)
        ensure_open(db, emp.id, approved_start, approved_end)
        if not emp.active or not emp.user_id or not db.get(m.User, emp.user_id).active:
            raise HTTPException(409, "Nhân viên không còn hoạt động.")
        old = None
        replaces = item.details.get("replaces_work")
        if replaces:
            old = svc.scoped(db, m.ApprovedWork, replaces, item.branch_id)
            if old.replaced_by or old.employee_id != emp.id:
                raise HTTPException(409, "Giờ công gốc đã thay đổi.")
            ensure_open(db, emp.id, old.start_at, old.end_at)
            if approved_start != item.start_at or approved_end != item.end_at:
                raise HTTPException(
                    422, "Duyệt đúng giờ đã đề nghị điều chỉnh hoặc từ chối và gửi lại."
                )
        overlap = db.scalar(
            select(m.ApprovedWork.id).where(
                m.ApprovedWork.employee_id == emp.id,
                m.ApprovedWork.replaced_by.is_(None),
                m.ApprovedWork.id != replaces,
                m.ApprovedWork.start_at < approved_end,
                m.ApprovedWork.end_at > approved_start,
            )
        )
        if overlap:
            raise HTTPException(409, "Đã có công được duyệt trong khoảng này.")
        from .approval_workflows import gate_decision

        if not gate_decision(db, user, item, "attendance", "approve", data.reason):
            return correction_dict(db, item)
        if old:
            old.replaced_by = item.id
            original = db.get(m.WorkCorrection, old.correction_id)
            original.details = {**original.details, "superseded": True}
            db.flush()
        db.add(
            m.ApprovedWork(
                branch_id=item.branch_id,
                employee_id=emp.id,
                correction_id=item.id,
                overtime=data.overtime.model_dump()
                if data.overtime
                else (old.overtime if old else None),
                start_at=approved_start,
                end_at=approved_end,
                break_start=item.break_start,
                break_end=item.break_end,
                approved_by=user.id,
            )
        )
    if action != "approve":
        from .approval_workflows import gate_decision

        gate_decision(db, user, item, "attendance", action, data.reason)
    item.status = {"approve": "approved", "reject": "rejected", "cancel": "cancelled"}[
        action
    ]
    item.version += 1
    db.add(
        m.WorkDecision(
            correction_id=item.id,
            actor_id=user.id,
            action=action,
            reason=data.reason,
            version=item.version,
        )
    )
    svc.audit(db, user, "attendance.correction." + action, item.id)
    svc.notify(
        db,
        emp.id,
        f"Yêu cầu điều chỉnh công của bạn đã { {'approve': 'được duyệt', 'reject': 'bị từ chối', 'cancel': 'được hủy'}[action] } bởi {user.name}. Mở Bảng chấm công để xem chi tiết.",
    )
    db.flush()
    if action == "approve":
        from .payroll import refresh_work_drafts

        refresh_work_drafts(
            db,
            user,
            emp,
            min(old.start_at, approved_start) if old else approved_start,
            max(old.end_at, approved_end) if old else approved_end,
        )
    return correction_dict(db, item)


def daily_segments(work):
    """Split UTC half-open work/break intervals into Vietnam calendar days."""
    cursor = work.start_at
    while cursor < work.end_at:
        day = cursor.astimezone(HCM).date()
        midnight = datetime.combine(
            day + timedelta(days=1), datetime.min.time(), tzinfo=HCM
        ).astimezone(timezone.utc)
        end = min(work.end_at, midnight)
        duration = int((end - cursor).total_seconds())
        if work.break_start:
            duration -= max(
                0,
                int(
                    (
                        min(end, work.break_end) - max(cursor, work.break_start)
                    ).total_seconds()
                ),
            )
        yield day, duration
        cursor = end


def month_bounds(month):
    try:
        first = date.fromisoformat(month + "-01")
        following = date(first.year + (first.month == 12), first.month % 12 + 1, 1)
    except ValueError:
        raise HTTPException(422, "Tháng không hợp lệ.") from None
    start = datetime.combine(first, datetime.min.time(), tzinfo=HCM)
    end = datetime.combine(following, datetime.min.time(), tzinfo=HCM)
    return start, end


@router.get("/attendance/daily-summary")
def daily_summary(day: date, user=Depends(manager), db=Depends(get_db)):
    start = datetime.combine(day, time.min, HCM)
    end = start + timedelta(days=1)
    now = m.now()

    def scoped(model):
        return (
            model.branch_id == user.branch_id,
            employee_condition(db, model.employee_id),
        )

    assignments = db.execute(
        select(m.ActiveAssignment, m.Shift)
        .join(m.Assignment, m.Assignment.id == m.ActiveAssignment.assignment_id)
        .join(m.Shift, m.Shift.id == m.Assignment.shift_id)
        .where(
            *scoped(m.ActiveAssignment),
            m.ActiveAssignment.start_at < end,
            m.ActiveAssignment.end_at > start,
        )
    ).all()
    shifts = {shift.id for _, shift in assignments}
    evidence_start = min([start, *(a.start_at for a, _ in assignments)])
    evidence_end = max([end, *(a.end_at for a, _ in assignments)])
    sessions = {}
    for session, shift_id in db.execute(
        select(m.AttendanceSession, m.Assignment.shift_id)
        .join(m.Assignment, m.Assignment.id == m.AttendanceSession.assignment_id)
        .where(*scoped(m.AttendanceSession), m.Assignment.shift_id.in_(shifts))
        .order_by(m.AttendanceSession.start_at.desc(), m.AttendanceSession.id)
    ):
        sessions.setdefault((session.employee_id, shift_id), session)

    corrections = defaultdict(list)
    for row in db.scalars(
        select(m.WorkCorrection)
        .where(
            *scoped(m.WorkCorrection),
            m.WorkCorrection.status.in_(("approved", "pending")),
            m.WorkCorrection.details["superseded"].astext.is_(None),
            m.WorkCorrection.start_at < evidence_end,
            m.WorkCorrection.end_at > evidence_start,
        )
        .order_by(m.WorkCorrection.created_at.desc(), m.WorkCorrection.id)
    ):
        corrections[row.employee_id].append(row)

    leave = defaultdict(list)
    for row in db.scalars(
        select(m.LeaveRequest).where(
            *scoped(m.LeaveRequest),
            m.LeaveRequest.status == "approved",
            m.LeaveRequest.start_at < evidence_end,
            m.LeaveRequest.end_at > evidence_start,
        )
    ):
        leave[row.employee_id].append(row)

    counts = dict(late=0, early=0, forgot_in=0, forgot_out=0, absent=0)
    matched_corrections = set()
    for assignment, shift in assignments:
        employee = assignment.employee_id
        begins, ends = assignment.start_at, assignment.end_at
        session = sessions.get((employee, shift.id))
        fixes = [
            row
            for row in corrections[employee]
            if row.details.get("shift_id") == shift.id
            or (session and session.correction_id == row.id)
            or (
                not row.details.get("shift_id")
                and row.start_at < ends
                and row.end_at > begins
            )
        ]
        matched_corrections.update(row.id for row in fixes)
        approved = [row for row in fixes if row.status == "approved"]
        clock_in = (
            session.start_at
            if session
            else min((row.start_at for row in approved), default=None)
        )
        clock_out = (
            session.end_at if session and session.status != "abandoned" else None
        )
        if clock_out is None:
            clock_out = max((row.end_at for row in approved), default=None)
        ended = ends <= now
        absent = (
            ended
            and not session
            and not fixes
            and not any(
                row.start_at <= begins and row.end_at >= ends for row in leave[employee]
            )
        )
        if start <= begins:
            grace = timedelta(minutes=shift.settings.get("late_grace_minutes", 0))
            counts["late"] += bool(clock_in and clock_in > begins + grace)
            counts["forgot_in"] += absent or any(
                row.details.get("forgot_in") for row in fixes
            )
        if ends <= end:
            grace = timedelta(minutes=shift.settings.get("early_grace_minutes", 0))
            counts["early"] += bool(clock_out and clock_out < ends - grace)
            counts["absent"] += absent
            counts["forgot_out"] += shift.settings.get("require_checkout", True) and (
                (ended and session is not None and clock_out is None)
                or any(row.details.get("forgot_out") for row in fixes)
            )

    for rows in corrections.values():
        for row in rows:
            if row.id not in matched_corrections:
                counts["forgot_in"] += start <= row.start_at < end and bool(
                    row.details.get("forgot_in")
                )
                counts["forgot_out"] += start < row.end_at <= end and bool(
                    row.details.get("forgot_out")
                )

    duplicate_credentials = (
        select(m.AttendanceEvent.credential_id)
        .join(
            m.AttendanceSession, m.AttendanceSession.id == m.AttendanceEvent.session_id
        )
        .where(
            *scoped(m.AttendanceSession),
            m.AttendanceEvent.server_time >= start,
            m.AttendanceEvent.server_time < end,
            m.AttendanceEvent.credential_id.is_not(None),
            m.AttendanceEvent.kind.in_(("in", "out")),
        )
        .group_by(m.AttendanceEvent.credential_id)
        .having(func.count(m.AttendanceSession.employee_id.distinct()) > 1)
    )
    return {
        **counts,
        "leave": sum(
            any(row.start_at < end and row.end_at > start for row in rows)
            for rows in leave.values()
        ),
        "extra": len({shift.id for _, shift in assignments if shift.is_extra}),
        "duplicate_devices": db.scalar(
            select(func.count()).select_from(duplicate_credentials.subquery())
        ),
    }


@router.get("/attendance/work")
def work(
    month: str = Query(pattern=r"^\d{4}-\d{2}$"),
    employee_id: str | None = None,
    user=Depends(actor),
    db=Depends(get_db),
):
    start, end = month_bounds(month)
    first, following = start.date(), end.date()
    stmt = select(m.ApprovedWork).where(
        m.ApprovedWork.replaced_by.is_(None),
        m.ApprovedWork.branch_id == user.branch_id,
        m.ApprovedWork.start_at < end,
        m.ApprovedWork.end_at > start,
    )
    from .authorization import employee_condition

    stmt = stmt.where(employee_condition(db, m.ApprovedWork.employee_id))
    if not is_manager(user):
        own = own_employee(db, user).id
        if employee_id and employee_id != own:
            raise HTTPException(404, "Không tìm thấy công.")
        employee_id = own
    if employee_id:
        access_employee(db, user, employee_id)
        stmt = stmt.where(m.ApprovedWork.employee_id == employee_id)
    grouped = {}
    for row in db.scalars(stmt):
        for day, duration in daily_segments(row):
            if first <= day < following:
                key = (row.employee_id, day)
                group = grouped.setdefault(
                    key,
                    dict(
                        employee_id=row.employee_id,
                        name=db.get(m.Employee, row.employee_id).name,
                        day=day.isoformat(),
                        seconds=0,
                        sources=[],
                    ),
                )
                group["seconds"] += duration
                group["sources"].append(row.id)
    return dict(
        month=month,
        seconds=sum(x["seconds"] for x in grouped.values()),
        days=sorted(
            grouped.values(), key=lambda x: (x["day"], x["name"], x["employee_id"])
        ),
        source="approved_manual_exceptions",
        payroll_ready=False,
    )
