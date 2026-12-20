"""Work completion requires an independent manager decision."""

from datetime import date, datetime, timedelta, timezone
from typing import Literal
from fastapi import APIRouter, Depends, HTTPException, Query
from pydantic import Field, field_validator
from sqlalchemy import select, func
from . import models as m, services as svc
from .schemas import Schema
from .security import actor, manager, is_manager, own_employee
from .db import get_db

router = APIRouter(prefix="/api/v1")


class Create(Schema):
    employee_id: str
    title: str = Field(min_length=3, max_length=120)
    description: str = Field(default="", max_length=2000)
    due_at: datetime
    checklist: list[str] = Field(min_length=1, max_length=30)
    priority: Literal["low", "medium", "high"] = "medium"
    require_photo: bool = False
    notify_completion: bool = True

    @field_validator("due_at")
    @classmethod
    def aware(cls, value):
        if value.tzinfo is None or value.utcoffset() is None:
            raise ValueError("Cần múi giờ.")
        return value.astimezone(timezone.utc)

    @field_validator("checklist")
    @classmethod
    def labels(cls, value):
        value = [x.strip() for x in value]
        if any(not x or len(x) > 200 for x in value) or len(set(value)) != len(value):
            raise ValueError("Checklist cần mục riêng biệt, 1–200 ký tự.")
        return value


class Progress(Schema):
    version: int = Field(ge=1)
    done: list[bool] = Field(max_length=30)


class Action(Schema):
    version: int = Field(ge=1)
    reason: str = Field(min_length=1)
    text_limits = {"reason": None}


def output(db, item):
    from .approval_workflows import progress

    return {
        "workflow": progress(db, "task", item),
        "id": item.id,
        "employee_id": item.employee_id,
        "name": db.get(m.Employee, item.employee_id).name,
        "department_id": db.get(m.Employee, item.employee_id).department_id,
        "title": item.title,
        "description": item.description,
        "due_at": item.due_at,
        "priority": item.priority,
        "require_photo": item.require_photo,
        "min_photos": item.min_photos,
        "camera_only": item.camera_only,
        "notify_completion": item.notify_completion,
        "allow_late": item.allow_late,
        "checklist": item.checklist,
        "status": item.status,
        "version": item.version,
        "overdue": item.status in ("assigned", "submitted") and item.due_at < m.now(),
        "history": [
            {
                "action": e.action,
                "reason": e.reason,
                "created_at": e.created_at,
                "actor": db.get(m.User, e.actor_id).name,
            }
            for e in db.scalars(
                select(m.StaffTaskEvent)
                .where(m.StaffTaskEvent.task_id == item.id)
                .order_by(m.StaffTaskEvent.version)
            )
        ],
    }


def record(db, user, item, action, reason):
    db.add(
        m.StaffTaskEvent(
            task_id=item.id,
            actor_id=user.id,
            action=action,
            reason=reason,
            version=item.version,
        )
    )
    svc.audit(db, user, "task." + action, item.id)
    db.flush()


@router.get("/staff-tasks")
def listing(
    page: int = Query(1, ge=1),
    status: str | None = None,
    mine: bool = False,
    q: str = Query("", max_length=120),
    due_from: date | None = None,
    due_to: date | None = None,
    employee_id: str | None = None,
    priority: Literal["low", "medium", "high"] | None = None,
    user=Depends(actor),
    db=Depends(get_db),
):
    stmt = select(m.StaffTask).where(m.StaffTask.branch_id == user.branch_id)
    from .authorization import employee_condition

    stmt = stmt.where(employee_condition(db, m.StaffTask.employee_id))
    if due_from and due_to and due_from > due_to:
        raise HTTPException(422, "Ngày bắt đầu phải trước ngày kết thúc.")
    hcm = timezone(timedelta(hours=7))
    if due_from:
        stmt = stmt.where(
            m.StaffTask.due_at >= datetime.combine(due_from, datetime.min.time(), hcm)
        )
    if due_to:
        stmt = stmt.where(
            m.StaffTask.due_at
            < datetime.combine(due_to + timedelta(days=1), datetime.min.time(), hcm)
        )
    if q.strip():
        term = q.strip().replace("\\", "\\\\").replace("%", "\\%").replace("_", "\\_")
        stmt = stmt.where(m.StaffTask.title.ilike(f"%{term}%", escape="\\"))
    if employee_id:
        stmt = stmt.where(m.StaffTask.employee_id == employee_id)
    if priority:
        stmt = stmt.where(m.StaffTask.priority == priority)
    if mine or not is_manager(user):
        if user.role == "owner" and db.get(m.Branch, user.branch_id).demo:
            employee_id = db.scalar(
                select(m.Employee.id).filter_by(
                    branch_id=user.branch_id,
                    user_id=user.id,
                )
            )
            stmt = stmt.where(
                m.StaffTask.employee_id == employee_id
                if employee_id
                else m.StaffTask.created_by == user.id
            )
        else:
            stmt = stmt.where(m.StaffTask.employee_id == own_employee(db, user).id)
    if status:
        if status not in ("assigned", "submitted", "completed", "cancelled"):
            raise HTTPException(422, "Trạng thái không hợp lệ.")
        stmt = stmt.where(m.StaffTask.status == status)
    total = db.scalar(select(func.count()).select_from(stmt.subquery()))
    rows = db.scalars(
        stmt.order_by(m.StaffTask.due_at, m.StaffTask.id)
        .offset((page - 1) * 30)
        .limit(30)
    )
    return {"items": [output(db, item) for item in rows], "total": total, "page": page}


@router.post("/staff-tasks", status_code=201)
def create(data: Create, user=Depends(manager), db=Depends(get_db)):
    svc.lock_branch(db, user)
    emp = svc.scoped(db, m.Employee, data.employee_id, user.branch_id)
    if not emp.active or not emp.user_id or not db.get(m.User, emp.user_id).active:
        raise HTTPException(422, "Cần nhân viên active có tài khoản để nhận việc.")
    if not m.now() < data.due_at <= m.now() + timedelta(days=366):
        raise HTTPException(422, "Hạn việc phải ở tương lai và trong một năm.")
    item = m.StaffTask(
        branch_id=user.branch_id,
        created_by=user.id,
        **data.model_dump(exclude={"checklist"}),
        checklist=[{"label": x, "done": False} for x in data.checklist],
    )
    db.add(item)
    db.flush()
    record(db, user, item, "create", "Giao việc")
    svc.notify(db, emp.id, "Bạn có việc mới: " + item.title)
    return output(db, item)


@router.put("/staff-tasks/{tid}/progress")
def progress(tid: str, data: Progress, user=Depends(actor), db=Depends(get_db)):
    svc.lock_branch(db, user)
    item = svc.scoped(db, m.StaffTask, tid, user.branch_id)
    if item.employee_id != own_employee(db, user).id:
        raise HTTPException(404, "Không tìm thấy công việc.")
    svc.expected(item.version, data.version)
    if item.status != "assigned":
        raise HTTPException(409, "Chỉ cập nhật việc đang thực hiện.")
    if len(data.done) != len(item.checklist):
        raise HTTPException(422, "Số mục checklist không khớp.")
    item.checklist = [
        {"label": x["label"], "done": done}
        for x, done in zip(item.checklist, data.done)
    ]
    item.version += 1
    record(db, user, item, "progress", "Cập nhật checklist")
    return output(db, item)


@router.post("/staff-tasks/{tid}/{action}")
def decide(
    tid: str, action: str, data: Action, user=Depends(actor), db=Depends(get_db)
):
    svc.lock_branch(db, user)
    item = svc.scoped(db, m.StaffTask, tid, user.branch_id)
    emp = db.get(m.Employee, item.employee_id)
    if action == "submit":
        if emp.user_id != user.id:
            raise HTTPException(404, "Không tìm thấy công việc.")
    elif action in ("approve", "return", "cancel"):
        if not is_manager(user):
            raise HTTPException(403, "Cần quyền quản lý cơ sở.")
        if action in ("approve", "return") and emp.user_id == user.id:
            raise HTTPException(403, "Cần quản lý khác kiểm tra việc của bạn.")
    else:
        raise HTTPException(404, "Thao tác không hợp lệ.")
    svc.expected(item.version, data.version)
    if action == "submit":
        if not item.allow_late and item.due_at <= m.now():
            raise HTTPException(409, "Công việc này không cho phép gửi sau hạn.")
        if item.status != "assigned" or not all(x["done"] for x in item.checklist):
            raise HTTPException(409, "Hoàn tất checklist trước khi gửi kiểm tra.")
        if item.require_photo:
            count = db.scalar(select(func.count()).select_from(m.PrivateFile).where(
                m.PrivateFile.task_id == item.id,
                m.PrivateFile.branch_id == item.branch_id,
                m.PrivateFile.deleted_at.is_(None),
                m.PrivateFile.expires_at > m.now(),
                m.PrivateFile.mime.in_(("image/jpeg", "image/png")),
            ))
            if count < item.min_photos:
                raise HTTPException(
                    409, f"Cần ít nhất {item.min_photos} ảnh để gửi kiểm tra. Hiện có {count} ảnh hợp lệ."
                )
        item.status = "submitted"
    elif action in ("approve", "return"):
        if item.status != "submitted":
            raise HTTPException(409, "Công việc chưa chờ kiểm tra.")
        from .approval_workflows import gate_decision

        if not gate_decision(db, user, item, "task", action, data.reason):
            return output(db, item)
        item.status = "completed" if action == "approve" else "assigned"
    else:
        if item.status not in ("assigned", "submitted"):
            raise HTTPException(409, "Công việc đã kết thúc.")
        from .approval_workflows import gate_decision

        gate_decision(db, user, item, "task", "cancel", data.reason)
        item.status = "cancelled"
    item.version += 1
    if action == "submit":
        from .approval_workflows import start_case

        start_case(db, user, item, "task")
    record(db, user, item, action, data.reason)
    if action == "approve" and item.status == "completed" and item.notify_completion:
        db.add(
            m.Notification(
                user_id=item.created_by,
                message="Công việc đã hoàn thành: " + item.title,
            )
        )
    if action != "submit":
        svc.notify(db, emp.id, "Công việc đã được cập nhật: " + item.title)
    return output(db, item)
