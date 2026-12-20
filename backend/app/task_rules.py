"""Deterministic recurring tasks, with live authority and occurrence deduplication."""

from datetime import datetime, time, timedelta, timezone
from types import SimpleNamespace
from zoneinfo import ZoneInfo

from fastapi import APIRouter, Depends, HTTPException, Query
from pydantic import Field, field_validator
from sqlalchemy import func, select

from . import models as m, services as svc
from .db import get_db, SessionLocal
from .schemas import Schema
from .security import manager, manages_branch
from .staff_tasks import Create as TaskCreate, record

router = APIRouter(prefix="/api/v1")
HCM = ZoneInfo("Asia/Ho_Chi_Minh")


class Rule(Schema):
    require_photo: bool = False
    min_photos: int = Field(default=1, ge=1, le=10, strict=True)
    camera_only: bool = False
    employee_id: str
    title: str = Field(min_length=3, max_length=120)
    description: str = Field(default="", max_length=2000)
    checklist: list[str] = Field(min_length=1, max_length=30)
    weekdays: list[int] = Field(min_length=1, max_length=7)
    run_time: str = Field(pattern=r"^([01]\d|2[0-3]):[0-5]\d$")
    due_minutes: int = Field(ge=1, le=1440)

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


@router.post("/task-rules", status_code=201)
def create(data: Rule, user=Depends(manager), db=Depends(get_db)):
    svc.lock_branch(db, user)
    recipient(db, user, data.employee_id)
    row = m.TaskRule(
        branch_id=user.branch_id,
        created_by=user.id,
        next_run_at=next_run(m.now(), data.weekdays, data.run_time),
        **data.model_dump(),
    )
    db.add(row)
    db.flush()
    svc.audit(db, user, "task.rule.create", row.id)
    return output(db, row)


@router.put("/task-rules/{rid}")
def edit(rid: str, data: Edit, user=Depends(manager), db=Depends(get_db)):
    svc.lock_branch(db, user)
    row = svc.scoped(db, m.TaskRule, rid, user.branch_id)
    svc.expected(row.version, data.version)
    svc.scoped(db, m.Employee, data.employee_id, user.branch_id)
    if data.active:
        recipient(db, user, data.employee_id)
    for key, value in data.model_dump(exclude={"version"}).items():
        if (
            key in {"require_photo", "min_photos", "camera_only"}
            and key not in data.model_fields_set
        ):
            continue
        setattr(row, key, value)
    row.created_by = user.id
    row.version += 1
    row.next_run_at = next_run(m.now(), data.weekdays, data.run_time)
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
    scheduled = row.next_run_at
    due_at = scheduled + timedelta(minutes=row.due_minutes)
    existing = db.scalar(
        select(m.TaskOccurrence.id).where(
            m.TaskOccurrence.rule_id == row.id, m.TaskOccurrence.run_at == scheduled
        )
    )
    if not existing:
        task = None
        if due_at > current:
            task = m.StaffTask(
                branch_id=row.branch_id,
                created_by=row.created_by,
                employee_id=row.employee_id,
                title=row.title,
                description=row.description,
                require_photo=row.require_photo,
                min_photos=row.min_photos,
                camera_only=row.camera_only,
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
    row.next_run_at = next_run(current, row.weekdays, row.run_time)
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
