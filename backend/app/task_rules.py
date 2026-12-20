"""Deterministic recurring tasks, with live authority and occurrence deduplication."""

from datetime import date, datetime, time, timedelta, timezone
from types import SimpleNamespace
from zoneinfo import ZoneInfo

from fastapi import APIRouter, Depends, HTTPException, Query
from pydantic import Field, field_validator, model_validator
from sqlalchemy import func, select

from . import models as m, services as svc
from .db import get_db, SessionLocal
from .schemas import Schema
from .security import manager, manages_branch
from .staff_tasks import Create as TaskCreate, record

router = APIRouter(prefix="/api/v1")
HCM = ZoneInfo("Asia/Ho_Chi_Minh")


class Options(Schema):
    start: date | None = Field(default=None, ge=date(1, 1, 2), le=date(9999, 12, 23))
    end: date | None = None
    extra_times: list[str] = Field(default_factory=list, max_length=11)
    allow_late: bool = True
    attendance: bool = False
    notify_completion: bool = True
    reminder: int = Field(default=0, ge=0, le=1439)


class Schedule(Schema):
    options: Options = Field(default_factory=Options)
    require_photo: bool = False
    min_photos: int = Field(default=1, ge=1, le=10, strict=True)
    camera_only: bool = False
    title: str = Field(min_length=3, max_length=120)
    description: str = Field(default="", max_length=2000)
    checklist: list[str] = Field(min_length=1, max_length=30)
    weekdays: list[int] = Field(min_length=1, max_length=7)
    run_time: str = Field(pattern=r"^([01]\d|2[0-3]):[0-5]\d$")
    due_minutes: int = Field(ge=1, le=1440)

    @model_validator(mode="after")
    def validate_options(self):
        opt = self.options
        times = [self.run_time, *opt.extra_times]
        if len(set(times)) != len(times) or any(
            len(t) != 5
            or t[2] != ":"
            or not t.replace(":", "").isascii()
            or not t[:2].isdigit()
            or not t[3:].isdigit()
            or int(t[:2]) > 23
            or int(t[3:]) > 59
            for t in times
        ):
            raise ValueError("Khung giờ không hợp lệ hoặc bị trùng.")
        if opt.start and opt.end and opt.start > opt.end:
            raise ValueError("Ngày kết thúc phải từ ngày bắt đầu.")
        if opt.reminder >= self.due_minutes:
            raise ValueError("Thời gian nhắc phải ngắn hơn thời gian làm việc.")
        return self

    @field_validator("checklist")
    @classmethod
    def labels(cls, value):
        return TaskCreate.labels(value)

    @field_validator("weekdays")
    @classmethod
    def days(cls, value):
        if len(set(value)) != len(value) or any(day < 0 or day > 6 for day in value):
            raise ValueError("Chọn các ngày trong tuần, không trùng.")
        return sorted(value)


class Rule(Schedule):
    employee_id: str


class Edit(Rule):
    active: bool
    version: int = Field(ge=1)


class Run(Schema):
    version: int = Field(ge=1)


def next_run(after, weekdays, run_time):
    local = after.astimezone(HCM)
    hour, minute = map(int, run_time.split(":"))
    for offset in range(8):
        day = local.date() + timedelta(days=offset)
        candidate = datetime.combine(day, time(hour, minute), tzinfo=HCM)
        if day.weekday() in weekdays and candidate > after:
            return candidate.astimezone(timezone.utc)
    raise ValueError("No valid weekday")


def upcoming(after, weekdays, run_time, options):
    if options.start:
        after = max(
            after,
            datetime.combine(options.start, time.min, tzinfo=HCM)
            - timedelta(seconds=1),
        )
    when = min(next_run(after, weekdays, t) for t in [run_time, *options.extra_times])
    if options.end and when.astimezone(HCM).date() > options.end:
        return None
    return when


def first_run(data):
    at = upcoming(m.now(), data.weekdays, data.run_time, data.options)
    if not at:
        if isinstance(data, Edit) and not data.active:
            return next_run(m.now(), data.weekdays, data.run_time)
        raise HTTPException(422, "Khoảng áp dụng không còn lượt giao phù hợp.")
    return at


def recipient(db, user, employee_id):
    employee = svc.scoped(db, m.Employee, employee_id, user.branch_id)
    if (
        not employee.active
        or not employee.user_id
        or not db.get(m.User, employee.user_id).active
    ):
        raise HTTPException(422, "Cần nhân viên đang hoạt động và có tài khoản.")
    return employee


def output(db, row):
    return {
        **{
            key: getattr(row, key)
            for key in (
                "id",
                "employee_id",
                "title",
                "description",
                "require_photo",
                "min_photos",
                "camera_only",
                "checklist",
                "weekdays",
                "run_time",
                "due_minutes",
                "next_run_at",
                "active",
                "version",
                "last_result",
            )
        },
        "name": db.get(m.Employee, row.employee_id).name,
        "options": Options(**row.options).model_dump(mode="json"),
    }


@router.get("/task-rules")
def listing(page: int = Query(1, ge=1), user=Depends(manager), db=Depends(get_db)):
    query = select(m.TaskRule).where(m.TaskRule.branch_id == user.branch_id)
    from .authorization import employee_condition

    query = query.where(employee_condition(db, m.TaskRule.employee_id))
    total = db.scalar(select(func.count()).select_from(query.subquery()))
    rows = db.scalars(
        query.order_by(m.TaskRule.next_run_at, m.TaskRule.id)
        .offset((page - 1) * 30)
        .limit(30)
    )
    return {"items": [output(db, row) for row in rows], "total": total}


def insert_rule(db, user, data, when):
    row = m.TaskRule(
        branch_id=user.branch_id,
        created_by=user.id,
        next_run_at=when,
        **data.model_dump(mode="json"),
    )
    db.add(row)
    db.flush()
    svc.audit(db, user, "task.rule.create", row.id)
    return row


@router.post("/task-rules", status_code=201)
def create(data: Rule, user=Depends(manager), db=Depends(get_db)):
    svc.lock_branch(db, user)
    recipient(db, user, data.employee_id)
    return output(db, insert_rule(db, user, data, first_run(data)))


def members(db, user):
    from .authorization import employee_condition

    return (
        select(m.Department.id, m.Department.name, m.Employee.id)
        .select_from(m.Employee)
        .join(m.Department, m.Employee.department_id == m.Department.id)
        .join(m.User, m.Employee.user_id == m.User.id)
        .join(m.Branch, m.Employee.branch_id == m.Branch.id)
        .where(
            m.Employee.branch_id == user.branch_id,
            m.Department.organization_id == m.Branch.organization_id,
            m.Employee.active,
            m.Department.active,
            m.User.active,
            employee_condition(
                db, m.Employee.id, "tasks.automation", include_own=False
            ),
        )
    )


@router.get("/task-rules/departments")
def departments(user=Depends(manager), db=Depends(get_db)):
    groups = {}
    for did, name, eid in db.execute(
        members(db, user).order_by(m.Department.name, m.Employee.id)
    ):
        groups.setdefault(did, {"id": did, "name": name, "employee_ids": []})[
            "employee_ids"
        ].append(eid)
    return list(groups.values())


class Batch(Schema):
    department_id: str
    employee_ids: list[str] = Field(min_length=1)
    rule: Schedule


@router.post("/task-rules/department", status_code=201)
def create_department(data: Batch, user=Depends(manager), db=Depends(get_db)):
    svc.lock_branch(db, user)
    ids = sorted(
        eid
        for _, _, eid in db.execute(
            members(db, user).where(m.Department.id == data.department_id)
        )
    )
    if not ids:
        raise HTTPException(404, "Không có bộ phận phù hợp trong phạm vi được giao.")
    if sorted(data.employee_ids) != ids:
        raise HTTPException(409, "Danh sách nhân viên đã thay đổi. Chọn lại bộ phận.")
    when = first_run(data.rule)
    for eid in ids:
        insert_rule(db, user, Rule(**data.rule.model_dump(), employee_id=eid), when)
    return {"created": len(ids)}


@router.put("/task-rules/{rid}")
def edit(rid: str, data: Edit, user=Depends(manager), db=Depends(get_db)):
    svc.lock_branch(db, user)
    row = svc.scoped(db, m.TaskRule, rid, user.branch_id)
    svc.expected(row.version, data.version)
    svc.scoped(db, m.Employee, data.employee_id, user.branch_id)
    if data.active:
        recipient(db, user, data.employee_id)
    if "options" not in data.model_fields_set:
        data.options = Options(**row.options)
        if (
            data.options.reminder >= data.due_minutes
            or data.run_time in data.options.extra_times
        ):
            raise HTTPException(422, "Kiểm tra lại khung giờ và thời gian nhắc.")
    for key, value in data.model_dump(mode="json", exclude={"version"}).items():
        if (
            key in {"require_photo", "min_photos", "camera_only"}
            and key not in data.model_fields_set
        ):
            continue
        setattr(row, key, value)
    row.created_by = user.id
    row.version += 1
    row.next_run_at = first_run(data)
    row.last_result = "Đã cập nhật cấu hình"
    svc.audit(db, user, "task.rule.update", row.id)
    return output(db, row)


@router.get("/task-rules/{rid}/runs")
def runs(rid: str, user=Depends(manager), db=Depends(get_db)):
    svc.scoped(db, m.TaskRule, rid, user.branch_id)
    return [
        {
            "id": row.id,
            "run_at": row.run_at,
            "status": row.status,
            "task_id": row.task_id,
            "created_at": row.created_at,
        }
        for row in db.scalars(
            select(m.TaskOccurrence)
            .where(m.TaskOccurrence.rule_id == rid)
            .order_by(m.TaskOccurrence.run_at.desc())
            .limit(30)
        )
    ]


def run_locked(db, rule_id, current):
    candidate = db.get(m.TaskRule, rule_id)
    if not candidate:
        return False
    # Same lock order as API mutations: branch, then rule. Re-read after waiting.
    branch = db.scalar(
        select(m.Branch).where(m.Branch.id == candidate.branch_id).with_for_update()
    )
    db.expire_all()
    row = db.scalar(
        select(m.TaskRule).where(m.TaskRule.id == rule_id).with_for_update()
    )
    if not row.active or row.next_run_at > current:
        return False
    author = db.get(m.User, row.created_by)
    employee = db.get(m.Employee, row.employee_id)
    account = db.get(m.User, employee.user_id) if employee.user_id else None
    context = SimpleNamespace(id=row.created_by, branch_id=row.branch_id)
    if (
        not branch.active
        or not author.active
        or not manages_branch(db, author, row.branch_id)
        or not employee.active
        or employee.branch_id != row.branch_id
        or not account
        or not account.active
    ):
        row.active = False
        row.version += 1
        row.last_result = "Tạm dừng: quyền hoặc người nhận không còn hợp lệ"
        svc.audit(db, context, "task.rule.pause", row.id)
        return True
    from .authorization import permits_employee

    if not permits_employee(db, author, row.branch_id, "tasks.automation", employee):
        row.active = False
        row.version += 1
        row.last_result = (
            "Tạm dừng: quyền giao tự động hoặc phạm vi người nhận đã thay đổi"
        )
        svc.audit(db, context, "task.rule.pause", row.id)
        return True
    options = Options(**row.options)
    scheduled = row.next_run_at
    due_at = scheduled + timedelta(minutes=row.due_minutes)
    existing = db.scalar(
        select(m.TaskOccurrence.id).where(
            m.TaskOccurrence.rule_id == row.id, m.TaskOccurrence.run_at == scheduled
        )
    )
    if not existing:
        task = None
        present = not options.attendance or db.scalar(
            select(m.AttendanceSession.id).where(
                m.AttendanceSession.branch_id == row.branch_id,
                m.AttendanceSession.employee_id == employee.id,
                m.AttendanceSession.status == "open",
                m.AttendanceSession.start_at <= scheduled,
                m.AttendanceSession.end_at.is_(None),
            )
        )
        if due_at > current and present:
            task = m.StaffTask(
                branch_id=row.branch_id,
                created_by=row.created_by,
                employee_id=row.employee_id,
                title=row.title,
                description=row.description,
                require_photo=row.require_photo,
                min_photos=row.min_photos,
                camera_only=row.camera_only,
                allow_late=options.allow_late,
                notify_completion=options.notify_completion,
                remind_at=due_at - timedelta(minutes=options.reminder)
                if options.reminder
                else None,
                due_at=due_at,
                checklist=[{"label": label, "done": False} for label in row.checklist],
            )
            db.add(task)
            db.flush()
            record(db, context, task, "create", "Giao tự động theo quy tắc")
            svc.notify(db, employee.id, "Bạn có công việc lặp mới: " + task.title)
        db.add(
            m.TaskOccurrence(
                rule_id=row.id,
                run_at=scheduled,
                task_id=task.id if task else None,
                status="created" if task else "skipped",
            )
        )
        row.last_result = (
            "Đã giao việc" if task else "Bỏ lượt đã quá hạn; không bù hàng loạt"
        )
        if not present:
            row.last_result = "Bỏ lượt vì nhân viên chưa chấm công"
    following = upcoming(current, row.weekdays, row.run_time, options)
    if following:
        row.next_run_at = following
    else:
        row.active = False
        row.last_result += " · Đã hết thời gian áp dụng"
    row.version += 1
    db.flush()
    return True


def run_due_once():
    with SessionLocal.begin() as db:
        current = m.now()
        rule_id = db.scalar(
            select(m.TaskRule.id)
            .where(m.TaskRule.active.is_(True), m.TaskRule.next_run_at <= current)
            .order_by(m.TaskRule.next_run_at, m.TaskRule.id)
            .limit(1)
        )
        return run_locked(db, rule_id, current) if rule_id else False


@router.post("/task-rules/{rid}/run")
def run_due(rid: str, data: Run, user=Depends(manager), db=Depends(get_db)):
    svc.lock_branch(db, user)
    row = svc.scoped(db, m.TaskRule, rid, user.branch_id)
    svc.expected(row.version, data.version)
    if not run_locked(db, rid, m.now()):
        raise HTTPException(409, "Quy tắc đang tắt hoặc chưa đến lượt chạy.")
    return output(db, db.get(m.TaskRule, rid))


def remind_tasks():
    with SessionLocal.begin() as db:
        now = m.now()
        for task in db.scalars(
            select(m.StaffTask)
            .where(m.StaffTask.remind_at <= now)
            .order_by(m.StaffTask.remind_at)
            .limit(200)
            .with_for_update(skip_locked=True)
        ):
            task.remind_at = None
            emp = db.get(m.Employee, task.employee_id)
            if (
                task.status == "assigned"
                and task.due_at > now
                and emp.active
                and emp.branch_id == task.branch_id
                and db.get(m.Branch, task.branch_id).active
                and emp.user_id
                and db.get(m.User, emp.user_id).active
            ):
                svc.notify(db, emp.id, "Sắp đến hạn công việc: " + task.title)
