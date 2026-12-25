"""Owner HRM configuration scoped to the active branch, with explicit supported policies."""

import base64
from io import BytesIO
from typing import Literal
from datetime import timedelta
from zoneinfo import ZoneInfo
from fastapi import APIRouter, Depends, HTTPException
from pydantic import Field
from sqlalchemy import select
from PIL import Image, UnidentifiedImageError
from . import models as m, services as svc
from .db import get_db
from .schemas import Schema
from .salary_settings import Salary
from .security import owner

router = APIRouter(prefix="/api/v1/owner-settings")


class Company(Schema):
    allow_overnight: bool = Field(default=True, strict=True)
    text_limits = {"logo": None}
    name: str = Field(min_length=2, max_length=120)
    address: str = Field(default="", max_length=240)
    logo: str = Field(default="", max_length=400000)


class Employees(Schema):
    require_identity: bool = Field(default=False, strict=True)
    prefix: str = Field(
        default="NV", min_length=1, max_length=12, pattern=r"^[A-Za-z0-9]+$"
    )
    format: Literal["compact", "dash"] = "compact"


class Contracts(Schema):
    format: int = Field(default=0, ge=0, le=7)


class Scheduling(Schema):
    show_positions: bool = Field(default=True, strict=True)
    close_sunday: bool = False
    allow_preferences: bool = True


class Attendance(Schema):
    checkout_minutes: int = Field(default=60, ge=0, le=1440)
    enforce_checkout_window: bool = False
    allow_schedule_conversion: bool = False
    require_tasks: bool = False
    notify_in: bool = False
    notify_out: bool = False
    notify_late: bool = False
    notify_early: bool = False
    edit_week_days: int = Field(default=45, ge=0, le=365)
    enforce_edit_week: bool = False
    edit_limits: list[dict] = Field(default_factory=list, max_length=10)


SCHEMAS = {
    "company": Company,
    "employees": Employees,
    "contracts": Contracts,
    "scheduling": Scheduling,
    "attendance": Attendance,
    "salary": Salary,
}


class Update(Schema):
    text_limits = {"values": None}
    version: int = Field(ge=0)
    values: dict


def values(db, branch_id, section):
    row = db.get(m.OwnerHrmSettings, (branch_id, section))
    if section == "scheduling":
        from .registration_settings import policy

        config = Scheduling(**row.values) if row else Scheduling()
        config.allow_preferences = policy(db, branch_id).enabled
        return config.model_dump()
    if row:
        return SCHEMAS[section](**row.values).model_dump()
    if section == "company":
        branch = db.get(m.Branch, branch_id)
        return Company(name=branch.name, address=branch.address).model_dump()
    return SCHEMAS[section]().model_dump()


@router.get("/recovery-employees")
def recovery_employees(user=Depends(owner), db=Depends(get_db)):
    return [
        dict(r)
        for r in db.execute(
            select(m.Employee.id, m.Employee.name, m.Employee.code, m.Employee.active)
            .where(m.Employee.branch_id == user.branch_id)
            .order_by(m.Employee.name, m.Employee.code)
        ).mappings()
    ]


@router.get("")
def read(user=Depends(owner), db=Depends(get_db)):
    return {
        section: {
            "version": (
                row.version
                if (row := db.get(m.OwnerHrmSettings, (user.branch_id, section)))
                else 0
            ),
            "values": values(db, user.branch_id, section),
        }
        for section in SCHEMAS
    }


@router.put("/{section}")
def save(
    section: Literal[
        "company", "employees", "contracts", "scheduling", "attendance", "salary"
    ],
    data: Update,
    user=Depends(owner),
    db=Depends(get_db),
):
    branch = svc.lock_branch(db, user)
    row = db.get(m.OwnerHrmSettings, (branch.id, section))
    svc.expected(row.version if row else 0, data.version)
    try:
        current = values(db, branch.id, section)
        parsed = SCHEMAS[section](**{**current, **data.values})
    except ValueError:
        raise HTTPException(422, "Giá trị cấu hình không hợp lệ.") from None
    payload = parsed.model_dump()
    if section == "company" and payload["logo"] and payload["logo"] != current["logo"]:
        try:
            raw = base64.b64decode(payload["logo"], validate=True)
            if len(raw) > 300000:
                raise ValueError()
            with Image.open(BytesIO(raw)) as image:
                if (
                    image.format not in {"PNG", "JPEG"}
                    or image.width * image.height > 4000000
                ):
                    raise ValueError()
                image.thumbnail((512, 512))
                buffer = BytesIO()
                image.convert("RGB").save(buffer, format="JPEG", quality=85)
                payload["logo"] = base64.b64encode(buffer.getvalue()).decode()
        except (ValueError, UnidentifiedImageError, OSError):
            raise HTTPException(
                422, "Logo cần là ảnh PNG/JPEG không quá 300 KB."
            ) from None
    if section == "company":
        branch.name = payload["name"]
        branch.address = payload["address"]
    if section == "attendance":
        seen = set()
        for limit in payload["edit_limits"]:
            if (
                set(limit) != {"department_id", "maximum"}
                or not isinstance(limit["department_id"], str)
                or not isinstance(limit["maximum"], int)
                or isinstance(limit["maximum"], bool)
                or not 1 <= limit["maximum"] <= 100
            ):
                raise HTTPException(
                    422, "Điều kiện giới hạn sửa cần bộ phận và số lần từ 1 đến 100."
                )
            dep = db.get(m.Department, limit["department_id"])
            if (
                not dep
                or not branch.organization_id
                or dep.organization_id != branch.organization_id
            ):
                raise HTTPException(404, "Không tìm thấy bộ phận trong doanh nghiệp.")
            if dep.id in seen or not dep.active:
                raise HTTPException(422, "Bộ phận cần đang hoạt động và không trùng.")
            seen.add(dep.id)
    if not row:
        row = m.OwnerHrmSettings(branch_id=branch.id, section=section, version=0)
        db.add(row)
    if (
        section == "scheduling"
        and payload["allow_preferences"] != current["allow_preferences"]
    ):
        from .registration_settings import policy as registration_policy

        config = registration_policy(db, branch.id)
        registration = db.get(m.RegistrationPolicy, branch.id)
        if not registration:
            registration = m.RegistrationPolicy(branch_id=branch.id)
            db.add(registration)
        registration.settings = {
            **config.model_dump(exclude={"version"}),
            "enabled": payload["allow_preferences"],
        }
        registration.version = config.version + 1
    if section == "salary":
        from .salary_settings import save_schedule

        overrides = payload["recovery_overrides"]
        if overrides:
            valid = set(
                db.scalars(
                    select(m.Employee.id).where(m.Employee.branch_id == branch.id)
                )
            )
            if not overrides.keys() <= valid:
                raise HTTPException(
                    422, "Nhân viên áp dụng hạn mức phải thuộc cơ sở đang chọn."
                )
        save_schedule(db, user, current, payload)
    row.values = payload
    row.version += 1
    if section == "salary":
        from .payroll import refresh_recovery_limits

        previous = current["recovery_overrides"]
        changed = {
            eid
            for eid in previous.keys() | overrides.keys()
            if previous.get(eid) != overrides.get(eid)
        }
        general = any(
            current[k] != payload[k]
            for k in ("recovery_mode", "recovery_percent", "recovery_fixed_vnd")
        )
        if general or changed:
            db.flush()
            refresh_recovery_limits(db, user, changed, overrides, general)
    branch.revision += 1
    svc.audit(db, user, "owner.settings.update." + section, branch.id)
    return {"version": row.version, "values": payload}


def employee_code(db, branch_id, number):
    config = values(db, branch_id, "employees")
    return f"{config['prefix']}{'-' if config['format'] == 'dash' else ''}{number:04d}"


def contract_code(db, branch_id, number, year, prefix):
    fmt = values(db, branch_id, "contracts")["format"]
    n = f"{number:04d}"
    return [
        f"{prefix}{number:06d}",
        f"{prefix}{n}/{year}NV",
        f"{prefix}{n}NV",
        f"{prefix}-{n}NV",
        f"{prefix}/{n}/{year}NV",
        f"{prefix}-{n}/{year}NV",
        f"{prefix}{number:06d}/{year}-NV",
        f"{prefix}{year}/{n}NV",
    ][fmt]


def check_overnight(db, branch_id, start, end):
    # A shift ending exactly at midnight occupies only the previous day.
    zone = ZoneInfo("Asia/Ho_Chi_Minh")
    if (
        start.astimezone(zone).date()
        != (end - timedelta(microseconds=1)).astimezone(zone).date()
    ):
        require_overnight(db, branch_id)


def require_overnight(db, branch_id):
    row = db.get(m.OwnerHrmSettings, (branch_id, "company"))
    if row and row.values.get("allow_overnight") is False:
        raise HTTPException(
            409,
            "Chi nhánh đã tắt làm việc qua đêm. Chọn giờ kết thúc muộn nhất là 00:00 ngày hôm sau.",
        )


def schedule_window(db, branch_id, start_at):
    if not values(db, branch_id, "scheduling")["close_sunday"]:
        return
    zone = ZoneInfo("Asia/Ho_Chi_Minh")
    start = start_at.astimezone(zone)
    monday = start.replace(hour=0, minute=0, second=0, microsecond=0) - timedelta(
        days=start.weekday()
    )
    cutoff = monday - timedelta(hours=4)
    if m.now() >= cutoff:
        raise HTTPException(
            409, "Tuần đã đóng xếp lịch từ 20:00 Chủ nhật trước tuần làm việc."
        )


def attendance_gate(db, user, record, now):
    from sqlalchemy import select, func

    config = values(db, user.branch_id, "attendance")
    assignment = (
        db.get(m.Assignment, record.assignment_id) if record.assignment_id else None
    )
    shift = db.get(m.Shift, assignment.shift_id) if assignment else None
    if (
        config["enforce_checkout_window"]
        and shift
        and now > shift.end_at + timedelta(minutes=config["checkout_minutes"])
    ):
        raise HTTPException(
            409, "Đã hết thời gian check-out; gửi ngoại lệ để quản lý đối chiếu."
        )
    if config["require_tasks"] and shift:
        pending = db.scalar(
            select(func.count())
            .select_from(m.StaffTask)
            .where(
                m.StaffTask.branch_id == user.branch_id,
                m.StaffTask.employee_id == record.employee_id,
                m.StaffTask.created_at <= shift.end_at,
                m.StaffTask.due_at >= shift.start_at,
                m.StaffTask.status.in_(["assigned"]),
            )
        )
        if pending:
            raise HTTPException(
                409,
                "Cần hoàn thành và gửi kiểm tra các công việc của ca trước khi check-out.",
            )


def capture_notice(db, user, record, purpose):
    config = values(db, user.branch_id, "attendance")
    assignment = (
        db.get(m.Assignment, record.assignment_id) if record.assignment_id else None
    )
    shift = db.get(m.Shift, assignment.shift_id) if assignment else None
    late = purpose == "in" and shift and record.start_at > shift.start_at
    from .checkout_plans import latest_end

    early = purpose == "out" and shift and record.end_at < (latest_end(db, record.id) or shift.end_at)
    enabled = (
        config["notify_in" if purpose == "in" else "notify_out"]
        or late
        and config["notify_late"]
        or early
        and config["notify_early"]
    )
    if not enabled:
        return
    ownership = db.get(m.BranchOwnership, user.branch_id)
    if ownership and ownership.user_id != user.id:
        suffix = " (vào muộn)" if late else " (về sớm)" if early else ""
        message = f"{user.name} vừa {'check-in' if purpose == 'in' else 'check-out'}{suffix}."
        if purpose == "out":
            zone = ZoneInfo("Asia/Ho_Chi_Minh")
            start = record.start_at.astimezone(zone)
            end = record.end_at.astimezone(zone)
            hours, remainder = divmod(int((end - start).total_seconds()), 3600)
            minutes, seconds = divmod(remainder, 60)
            message += (
                f" {start:%d/%m %H:%M:%S} – {end:%d/%m %H:%M:%S}"
                f" · {hours:02}:{minutes:02}:{seconds:02} (giờ:phút:giây). Công chờ đối chiếu."
            )
        db.add(
            m.Notification(
                user_id=ownership.user_id,
                message=message,
                event_key=f"attendance:{record.id}:{purpose}",
            )
        )


def review_limits(db, user, employee, item):
    if user.role == "owner":
        return
    from sqlalchemy import select, func

    config = values(db, user.branch_id, "attendance")
    local_end = item.end_at.astimezone(ZoneInfo("Asia/Ho_Chi_Minh"))
    end_week = local_end.replace(hour=0, minute=0, second=0, microsecond=0) + timedelta(
        days=7 - local_end.weekday()
    )
    if config["enforce_edit_week"] and m.now() >= end_week + timedelta(
        days=config["edit_week_days"]
    ):
        raise HTTPException(
            409, "Đã hết thời gian duyệt điều chỉnh công sau tuần làm việc."
        )
    limit = next(
        (
            entry["maximum"]
            for entry in config["edit_limits"]
            if entry["department_id"] == employee.department_id
        ),
        None,
    )
    if limit is not None:
        now = m.now().astimezone(ZoneInfo("Asia/Ho_Chi_Minh"))
        month = now.replace(day=1, hour=0, minute=0, second=0, microsecond=0)
        count = db.scalar(
            select(func.count())
            .select_from(m.WorkDecision)
            .join(m.WorkCorrection, m.WorkCorrection.id == m.WorkDecision.correction_id)
            .join(m.Employee, m.Employee.id == m.WorkCorrection.employee_id)
            .where(
                m.WorkDecision.actor_id == user.id,
                m.WorkDecision.action == "approve",
                m.WorkDecision.created_at >= month,
                m.WorkCorrection.branch_id == user.branch_id,
                m.Employee.department_id == employee.department_id,
            )
        )
        if count >= limit:
            raise HTTPException(
                409, "Đã đạt giới hạn duyệt điều chỉnh công theo bộ phận trong tháng."
            )
