"""Branch-only news and policies, with acknowledgements bound to published versions."""

from typing import Literal

from fastapi import APIRouter, Depends, HTTPException, Query
from pydantic import Field, field_validator
from sqlalchemy import and_, func, select

from . import models as m, services as svc
from .db import get_db
from .schemas import Schema
from .security import actor, manager, is_manager, own_employee

router = APIRouter(prefix="/api/v1/internal-posts")


class Content(Schema):
    text_limits = {"body": 100000}
    title: str = Field(min_length=2, max_length=120)
    body: str = Field(min_length=1, max_length=100000)


class Create(Content):
    kind: Literal["bulletin", "announcement", "message", "policy"]


class Edit(Content):
    version: int = Field(ge=1)


class Decision(Schema):
    version: int = Field(ge=1)
    reason: str = Field(min_length=3, max_length=500)


class Read(Schema):
    revision: int = Field(ge=1)


def version_for(db, row, number):
    return db.scalar(
        select(m.InternalRevision).where(
            m.InternalRevision.post_id == row.id, m.InternalRevision.revision == number
        )
    )


def access(db, user, pid):
    row = svc.scoped(db, m.InternalPost, pid, user.branch_id)
    if not is_manager(user) and (row.archived or row.active_revision is None):
        raise HTTPException(404, "Không tìm thấy nội dung nội bộ.")
    return row


def roster(branch_id):
    return (
        select(m.Employee.id, m.Employee.name, m.User.id.label("user_id"))
        .join(m.User, m.User.id == m.Employee.user_id)
        .where(
            m.Employee.branch_id == branch_id,
            m.Employee.active.is_(True),
            m.User.active.is_(True),
            m.User.role == "employee",
        )
    )


def record(db, user, row, action, reason):
    db.add(
        m.InternalPostEvent(
            post_id=row.id,
            revision=row.latest_revision,
            version=row.version,
            actor_id=user.id,
            action=action,
            reason=reason,
        )
    )
    svc.audit(db, user, "internal." + action, row.id)


def output(db, user, row):
    content = version_for(
        db, row, row.latest_revision if is_manager(user) else row.active_revision
    )
    active = version_for(db, row, row.active_revision) if row.active_revision else None
    acknowledged = bool(
        active
        and db.scalar(
            select(m.InternalRead.id).where(
                m.InternalRead.revision_id == active.id,
                m.InternalRead.user_id == user.id,
            )
        )
    )
    return {
        "id": row.id,
        "kind": row.kind,
        "title": content.title,
        "excerpt": content.body[:180],
        "latest_revision": row.latest_revision
        if is_manager(user)
        else row.active_revision,
        "active_revision": row.active_revision,
        "archived": row.archived,
        "version": row.version,
        "acknowledged": acknowledged,
        "read_count": db.scalar(
            select(func.count())
            .select_from(m.InternalRead)
            .where(m.InternalRead.revision_id == active.id)
        )
        if active and is_manager(user)
        else None,
        "created_at": row.created_at,
    }


@router.get("")
def listing(
    kind: Literal["bulletin", "announcement", "message", "policy"] | None = None,
    q: str = Query("", max_length=120),
    include_archived: bool = False,
    page: int = Query(1, ge=1),
    page_size: int = Query(30, ge=1, le=100),
    user=Depends(actor),
    db=Depends(get_db),
):
    number = (
        m.InternalPost.latest_revision
        if is_manager(user)
        else m.InternalPost.active_revision
    )
    query = (
        select(m.InternalPost)
        .join(
            m.InternalRevision,
            and_(
                m.InternalRevision.post_id == m.InternalPost.id,
                m.InternalRevision.revision == number,
            ),
        )
        .where(m.InternalPost.branch_id == user.branch_id)
    )
    if not is_manager(user) or not include_archived:
        query = query.where(m.InternalPost.archived.is_(False))
    if not is_manager(user):
        query = query.where(m.InternalPost.active_revision.is_not(None))
    if kind:
        query = query.where(m.InternalPost.kind == kind)
    if q:
        query = query.where(m.InternalRevision.title.icontains(q, autoescape=True))
    total = db.scalar(select(func.count()).select_from(query.subquery()))
    rows = db.scalars(
        query.order_by(m.InternalPost.created_at.desc(), m.InternalPost.id)
        .offset((page - 1) * page_size)
        .limit(page_size)
    )
    return {"items": [output(db, user, row) for row in rows], "total": total}


@router.post("", status_code=201)
def create(data: Create, user=Depends(manager), db=Depends(get_db)):
    svc.lock_branch(db, user)
    row = m.InternalPost(branch_id=user.branch_id, kind=data.kind)
    db.add(row)
    db.flush()
    db.add(
        m.InternalRevision(
            post_id=row.id,
            revision=1,
            title=data.title,
            body=data.body,
            actor_id=user.id,
        )
    )
    db.flush()
    record(db, user, row, "draft", "Tạo bản nháp")
    return output(db, user, row)


DEFAULT_GREETING = "Chúc bạn một ngày làm việc hiệu quả"


class GreetingUpdate(Schema):
    @field_validator("message", mode="before")
    @classmethod
    def trim_message(cls, value):
        return value.strip() if isinstance(value, str) else value

    message: str = Field(min_length=1, max_length=80)
    version: int = Field(ge=0)


def greeting_output(row):
    return {
        "message": row.message if row else DEFAULT_GREETING,
        "version": row.version if row else 0,
    }


@router.get("/greeting")
def get_greeting(user=Depends(actor), db=Depends(get_db)):
    return greeting_output(db.get(m.BranchGreeting, user.branch_id))


@router.put("/greeting")
def update_greeting(data: GreetingUpdate, user=Depends(manager), db=Depends(get_db)):
    svc.lock_branch(db, user)
    row = db.get(m.BranchGreeting, user.branch_id)
    svc.expected(row.version if row else 0, data.version)
    if row:
        row.message = data.message
        row.version += 1
    else:
        row = m.BranchGreeting(
            branch_id=user.branch_id, message=data.message, version=1
        )
        db.add(row)
    svc.audit(db, user, "internal.greeting.update", user.branch_id)
    db.flush()
    return greeting_output(row)


@router.put("/{pid}")
def edit(pid: str, data: Edit, user=Depends(manager), db=Depends(get_db)):
    svc.lock_branch(db, user)
    row = svc.scoped(db, m.InternalPost, pid, user.branch_id)
    svc.expected(row.version, data.version)
    if row.archived:
        raise HTTPException(409, "Khôi phục nội dung trước khi sửa.")
    row.latest_revision += 1
    row.version += 1
    db.add(
        m.InternalRevision(
            post_id=row.id,
            revision=row.latest_revision,
            title=data.title,
            body=data.body,
            actor_id=user.id,
        )
    )
    db.flush()
    record(db, user, row, "revise", "Cập nhật nội dung")
    return output(db, user, row)


@router.get("/{pid}")
def detail(pid: str, user=Depends(actor), db=Depends(get_db)):
    row = access(db, user, pid)
    versions = select(m.InternalRevision).where(m.InternalRevision.post_id == row.id)
    if not is_manager(user):
        versions = versions.where(m.InternalRevision.revision == row.active_revision)
    published = set(
        db.scalars(
            select(m.InternalPublication.revision_id)
            .join(
                m.InternalRevision,
                m.InternalRevision.id == m.InternalPublication.revision_id,
            )
            .where(m.InternalRevision.post_id == row.id)
        )
    )
    return {
        **output(db, user, row),
        "events": [
            {
                "action": event.action,
                "reason": event.reason,
                "revision": event.revision,
                "created_at": event.created_at,
            }
            for event in db.scalars(
                select(m.InternalPostEvent)
                .where(m.InternalPostEvent.post_id == row.id)
                .order_by(m.InternalPostEvent.version.desc())
            )
        ]
        if is_manager(user)
        else [],
        "revisions": [
            {
                "id": version.id,
                "revision": version.revision,
                "title": version.title,
                "body": version.body,
                "created_at": version.created_at,
                "published": version.id in published,
            }
            for version in db.scalars(
                versions.order_by(m.InternalRevision.revision.desc())
            )
        ],
    }


@router.post("/{pid}/publish")
def publish(pid: str, data: Decision, user=Depends(manager), db=Depends(get_db)):
    svc.lock_branch(db, user)
    row = svc.scoped(db, m.InternalPost, pid, user.branch_id)
    svc.expected(row.version, data.version)
    if row.archived or row.active_revision == row.latest_revision:
        raise HTTPException(409, "Không còn nháp hợp lệ để phát hành.")
    content = version_for(db, row, row.latest_revision)
    db.add(m.InternalPublication(revision_id=content.id, actor_id=user.id))
    row.active_revision = row.latest_revision
    row.version += 1
    record(db, user, row, "publish", data.reason)
    for employee_id in db.scalars(
        roster(row.branch_id).with_only_columns(m.Employee.id)
    ):
        svc.notify(db, employee_id, "Nội dung nội bộ mới: " + content.title)
    db.flush()
    return output(db, user, row)


@router.post("/{pid}/archive")
def archive(pid: str, data: Decision, user=Depends(manager), db=Depends(get_db)):
    svc.lock_branch(db, user)
    row = svc.scoped(db, m.InternalPost, pid, user.branch_id)
    svc.expected(row.version, data.version)
    row.archived = not row.archived
    row.version += 1
    record(db, user, row, "archive" if row.archived else "restore", data.reason)
    return output(db, user, row)


@router.post("/{pid}/read")
def read(pid: str, data: Read, user=Depends(actor), db=Depends(get_db)):
    svc.lock_branch(db, user)
    row = access(db, user, pid)
    employee = own_employee(db, user)
    if not employee.active:
        raise HTTPException(403, "Hồ sơ nhân viên đã ngừng hoạt động.")
    if row.archived or row.active_revision != data.revision:
        raise HTTPException(
            409,
            "Nội dung đã có phiên bản mới hoặc được lưu trữ. Tải lại trước khi xác nhận.",
        )
    content = version_for(db, row, data.revision)
    receipt = db.scalar(
        select(m.InternalRead).where(
            m.InternalRead.revision_id == content.id, m.InternalRead.user_id == user.id
        )
    )
    if not receipt:
        receipt = m.InternalRead(revision_id=content.id, user_id=user.id)
        db.add(receipt)
        db.flush()
        svc.audit(db, user, "internal.read", row.id)
    return {"ok": True, "revision": data.revision, "read_at": receipt.created_at}


@router.get("/{pid}/receipts")
def receipts(
    pid: str, page: int = Query(1, ge=1), user=Depends(manager), db=Depends(get_db)
):
    row = svc.scoped(db, m.InternalPost, pid, user.branch_id)
    content = version_for(db, row, row.active_revision) if row.active_revision else None
    if content is None:
        return {"items": [], "total": 0, "read": 0, "revision": None}
    people = roster(row.branch_id).subquery()
    query = select(
        people.c.id.label("employee_id"),
        people.c.name,
        m.InternalRead.created_at.label("read_at"),
    ).outerjoin(
        m.InternalRead,
        and_(
            m.InternalRead.user_id == people.c.user_id,
            m.InternalRead.revision_id == content.id,
        ),
    )
    return {
        "items": [
            dict(item)
            for item in db.execute(
                query.order_by(people.c.name, people.c.id)
                .offset((page - 1) * 30)
                .limit(30)
            ).mappings()
        ],
        "total": db.scalar(select(func.count()).select_from(people)),
        "read": db.scalar(
            select(func.count()).select_from(
                query.where(m.InternalRead.id.is_not(None)).subquery()
            )
        ),
        "revision": row.active_revision,
    }
