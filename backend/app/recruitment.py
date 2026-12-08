"""Branch-scoped recruitment. Hiring is a single locked transaction."""

from typing import Literal

from fastapi import APIRouter, Depends, HTTPException, Query
from pydantic import Field, field_validator, model_validator
from sqlalchemy import func, select

from . import models as m, services as svc
from .db import get_db
from .schemas import Schema, Version
from .security import manager

router = APIRouter(prefix="/api/v1/recruitment")
PostStatus = Literal["draft", "open", "closed"]
CandidateStatus = Literal["applied", "interview", "offered", "hired", "rejected"]


class ChannelCreate(Schema):
    name: str = Field(min_length=2, max_length=80)


class ChannelEdit(ChannelCreate):
    active: bool
    version: int = Field(ge=1)


class PostCreate(Schema):
    text_limits = {"description": 10000}
    title: str = Field(min_length=2, max_length=120)
    position: str = Field(min_length=1, max_length=80)
    description: str = Field(default="", max_length=10000)
    slots: int = Field(default=1, ge=1, le=1000)
    status: PostStatus = "draft"


class PostEdit(PostCreate):
    version: int = Field(ge=1)


class CandidateInfo(Schema):
    name: str = Field(min_length=2, max_length=120)
    email: str | None = Field(
        default=None, max_length=254, pattern=r"^[^@\s]+@[^@\s]+\.[^@\s]+$"
    )
    channel_id: str | None = None
    notes: str = Field(default="", max_length=3000)

    @field_validator("email", mode="before")
    @classmethod
    def normalize_email(cls, value):
        return value.strip().lower() or None if isinstance(value, str) else value


class CandidateCreate(CandidateInfo):
    post_id: str


class CandidateEdit(CandidateInfo):
    version: int = Field(ge=1)


class Transition(Schema):
    version: int = Field(ge=1)
    status: Literal["interview", "offered", "rejected"]
    reason: str = Field(min_length=3, max_length=500)


class Hire(Schema):
    version: int = Field(ge=1)
    code: str = Field(min_length=1, max_length=40, pattern=r"^[A-Za-z0-9_-]+$")
    weekly_minutes: int = Field(ge=60, le=10080)
    target_minutes: int = Field(ge=60, le=10080)
    reason: str = Field(min_length=3, max_length=500)

    @model_validator(mode="after")
    def limits(self):
        if self.target_minutes > self.weekly_minutes:
            raise ValueError("Giờ mục tiêu không được vượt giới hạn tuần.")
        return self


def hired_count(db, post_id):
    return db.scalar(
        select(func.count())
        .select_from(m.Candidate)
        .where(m.Candidate.post_id == post_id, m.Candidate.status == "hired")
    )


def channel_dict(row):
    return {key: getattr(row, key) for key in ("id", "name", "active", "version")}


def post_dict(db, row):
    return {
        **{
            key: getattr(row, key)
            for key in (
                "id",
                "title",
                "position",
                "description",
                "slots",
                "status",
                "version",
                "created_at",
                "deleted",
            )
        },
        "hired": hired_count(db, row.id),
        "candidate_count": db.scalar(
            select(func.count())
            .select_from(m.Candidate)
            .where(
                m.Candidate.post_id == row.id,
                m.Candidate.branch_id == row.branch_id,
            )
        ),
    }


def candidate_dict(db, row):
    post = db.get(m.RecruitmentPost, row.post_id)
    channel = db.get(m.RecruitmentChannel, row.channel_id) if row.channel_id else None
    return {
        **{
            key: getattr(row, key)
            for key in (
                "id",
                "name",
                "email",
                "notes",
                "status",
                "post_id",
                "channel_id",
                "employee_id",
                "version",
                "created_at",
            )
        },
        "post_title": post.title,
        "channel_name": channel.name if channel else None,
    }


def record(db, user, row, action, reason):
    db.add(
        m.CandidateEvent(
            candidate_id=row.id,
            actor_id=user.id,
            action=action,
            reason=reason,
            version=row.version,
        )
    )
    svc.audit(db, user, "recruitment.candidate." + action, row.id)


def validate_channel(db, user, channel_id, previous=None):
    if channel_id:
        channel = svc.scoped(db, m.RecruitmentChannel, channel_id, user.branch_id)
        if not channel.active and channel_id != previous:
            raise HTTPException(422, "Chọn kênh tuyển dụng đang hoạt động.")


@router.get("/channels")
def channels(user=Depends(manager), db=Depends(get_db)):
    return [
        channel_dict(row)
        for row in db.scalars(
            select(m.RecruitmentChannel)
            .where(m.RecruitmentChannel.branch_id == user.branch_id)
            .order_by(m.RecruitmentChannel.name, m.RecruitmentChannel.id)
        )
    ]


@router.post("/channels", status_code=201)
def create_channel(data: ChannelCreate, user=Depends(manager), db=Depends(get_db)):
    svc.lock_branch(db, user)
    row = m.RecruitmentChannel(branch_id=user.branch_id, **data.model_dump())
    db.add(row)
    db.flush()
    svc.audit(db, user, "recruitment.channel.create", row.id)
    return channel_dict(row)


@router.put("/channels/{cid}")
def edit_channel(
    cid: str, data: ChannelEdit, user=Depends(manager), db=Depends(get_db)
):
    svc.lock_branch(db, user)
    row = svc.scoped(db, m.RecruitmentChannel, cid, user.branch_id)
    svc.expected(row.version, data.version)
    row.name, row.active = data.name, data.active
    row.version += 1
    svc.audit(db, user, "recruitment.channel.update", row.id)
    return channel_dict(row)


@router.get("/posts")
def posts(
    q: str = Query("", max_length=120),
    status: PostStatus | None = None,
    deleted: bool = False,
    page: int = Query(1, ge=1),
    page_size: int = Query(30, ge=1, le=100),
    user=Depends(manager),
    db=Depends(get_db),
):
    query = select(m.RecruitmentPost).where(
        m.RecruitmentPost.branch_id == user.branch_id,
        m.RecruitmentPost.deleted == deleted,
    )
    if status:
        query = query.where(m.RecruitmentPost.status == status)
    if q:
        query = query.where(m.RecruitmentPost.title.icontains(q, autoescape=True))
    total = db.scalar(select(func.count()).select_from(query.subquery()))
    rows = db.scalars(
        query.order_by(m.RecruitmentPost.created_at.desc(), m.RecruitmentPost.id)
        .offset((page - 1) * page_size)
        .limit(page_size)
    )
    return {"items": [post_dict(db, row) for row in rows], "total": total}


@router.post("/posts", status_code=201)
def create_post(data: PostCreate, user=Depends(manager), db=Depends(get_db)):
    svc.lock_branch(db, user)
    row = m.RecruitmentPost(branch_id=user.branch_id, **data.model_dump())
    db.add(row)
    db.flush()
    svc.audit(db, user, "recruitment.post.create", row.id)
    return post_dict(db, row)


@router.put("/posts/{pid}")
def edit_post(pid: str, data: PostEdit, user=Depends(manager), db=Depends(get_db)):
    svc.lock_branch(db, user)
    row = svc.scoped(db, m.RecruitmentPost, pid, user.branch_id)
    svc.expected(row.version, data.version)
    if row.deleted:
        raise HTTPException(409, "Tin tuyển dụng đã xóa; không thể sửa.")
    if data.slots < hired_count(db, row.id):
        raise HTTPException(409, "Không giảm chỉ tiêu dưới số ứng viên đã tuyển.")
    for key, value in data.model_dump(exclude={"version"}).items():
        setattr(row, key, value)
    row.version += 1
    svc.audit(db, user, "recruitment.post.update", row.id)
    return post_dict(db, row)


@router.post("/posts/{pid}/delete")
def delete_post(pid: str, data: Version, user=Depends(manager), db=Depends(get_db)):
    svc.lock_branch(db, user)
    row = svc.scoped(db, m.RecruitmentPost, pid, user.branch_id)
    svc.expected(row.version, data.version)
    if row.deleted:
        raise HTTPException(409, "Tin tuyển dụng đã xóa.")
    row.deleted = True
    row.status = "closed"
    row.version += 1
    svc.audit(db, user, "recruitment.post.delete", row.id)
    return post_dict(db, row)


@router.get("/candidates")
def candidates(
    q: str = Query("", max_length=120),
    status: CandidateStatus | None = None,
    post_id: str | None = None,
    page: int = Query(1, ge=1),
    user=Depends(manager),
    db=Depends(get_db),
):
    query = select(m.Candidate).where(m.Candidate.branch_id == user.branch_id)
    if status:
        query = query.where(m.Candidate.status == status)
    if post_id:
        svc.scoped(db, m.RecruitmentPost, post_id, user.branch_id)
        query = query.where(m.Candidate.post_id == post_id)
    if q:
        query = query.where(
            m.Candidate.name.icontains(q, autoescape=True)
            | m.Candidate.email.icontains(q, autoescape=True)
        )
    total = db.scalar(select(func.count()).select_from(query.subquery()))
    rows = db.scalars(
        query.order_by(m.Candidate.created_at.desc(), m.Candidate.id)
        .offset((page - 1) * 30)
        .limit(30)
    )
    return {"items": [candidate_dict(db, row) for row in rows], "total": total}


@router.get("/candidates/{cid}")
def candidate_detail(cid: str, user=Depends(manager), db=Depends(get_db)):
    row = svc.scoped(db, m.Candidate, cid, user.branch_id)
    return {
        **candidate_dict(db, row),
        "history": [
            {
                "action": event.action,
                "reason": event.reason,
                "created_at": event.created_at,
                "version": event.version,
            }
            for event in db.scalars(
                select(m.CandidateEvent)
                .where(m.CandidateEvent.candidate_id == row.id)
                .order_by(m.CandidateEvent.version)
            )
        ],
    }


@router.post("/candidates", status_code=201)
def create_candidate(data: CandidateCreate, user=Depends(manager), db=Depends(get_db)):
    svc.lock_branch(db, user)
    post = svc.scoped(db, m.RecruitmentPost, data.post_id, user.branch_id)
    if post.deleted or post.status != "open":
        raise HTTPException(409, "Tin tuyển dụng chưa mở hoặc đã đóng.")
    validate_channel(db, user, data.channel_id)
    row = m.Candidate(branch_id=user.branch_id, **data.model_dump())
    db.add(row)
    db.flush()
    record(db, user, row, "applied", "Tiếp nhận hồ sơ")
    return candidate_dict(db, row)


@router.put("/candidates/{cid}")
def edit_candidate(
    cid: str, data: CandidateEdit, user=Depends(manager), db=Depends(get_db)
):
    svc.lock_branch(db, user)
    row = svc.scoped(db, m.Candidate, cid, user.branch_id)
    svc.expected(row.version, data.version)
    if row.status in ("hired", "rejected"):
        raise HTTPException(409, "Hồ sơ đã kết thúc; không sửa thông tin lịch sử.")
    validate_channel(db, user, data.channel_id, row.channel_id)
    for key, value in data.model_dump(exclude={"version"}).items():
        setattr(row, key, value)
    row.version += 1
    record(db, user, row, "edit", "Cập nhật hồ sơ")
    return candidate_dict(db, row)


@router.post("/candidates/{cid}/transition")
def transition(cid: str, data: Transition, user=Depends(manager), db=Depends(get_db)):
    svc.lock_branch(db, user)
    row = svc.scoped(db, m.Candidate, cid, user.branch_id)
    svc.expected(row.version, data.version)
    allowed = {
        "applied": {"interview", "rejected"},
        "interview": {"offered", "rejected"},
        "offered": {"rejected"},
    }
    if data.status not in allowed.get(row.status, set()):
        raise HTTPException(409, "Không thể chuyển trạng thái hồ sơ theo bước này.")
    if (
        data.status != "rejected"
        and db.get(m.RecruitmentPost, row.post_id).status != "open"
    ):
        raise HTTPException(409, "Tin tuyển dụng đã đóng.")
    row.status = data.status
    row.version += 1
    record(db, user, row, data.status, data.reason)
    return candidate_dict(db, row)


@router.post("/candidates/{cid}/hire")
def hire(cid: str, data: Hire, user=Depends(manager), db=Depends(get_db)):
    branch = svc.lock_branch(db, user)
    row = svc.scoped(db, m.Candidate, cid, user.branch_id)
    svc.expected(row.version, data.version)
    post = db.get(m.RecruitmentPost, row.post_id)
    if row.status != "offered" or row.employee_id or post.status != "open":
        raise HTTPException(
            409, "Chỉ tuyển hồ sơ đang đề nghị nhận việc của tin đang mở."
        )
    if hired_count(db, post.id) >= post.slots:
        raise HTTPException(409, "Tin đã đủ chỉ tiêu tuyển dụng.")
    from .subscription_payments import check_employee_capacity

    check_employee_capacity(db, branch, user)
    employee = m.Employee(
        branch_id=user.branch_id,
        name=row.name,
        position=post.position,
        code=data.code,
        weekly_minutes=data.weekly_minutes,
        target_minutes=data.target_minutes,
    )
    db.add(employee)
    db.flush()
    row.employee_id, row.status = employee.id, "hired"
    row.version += 1
    branch.revision += 1
    record(db, user, row, "hired", data.reason)
    svc.audit(db, user, "employee.create", employee.id)
    db.flush()
    return candidate_dict(db, row)
