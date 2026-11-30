"""Private internal contract registry; publication is not a legal signature."""

from datetime import timezone
from typing import Literal

from fastapi import APIRouter, Depends, HTTPException, Query
from pydantic import AwareDatetime, Field, model_validator
from sqlalchemy import func, select

from . import models as m, services as svc
from .db import get_db
from .schemas import Schema
from .security import actor, owner, own_employee

router = APIRouter(prefix="/api/v1")


class TemplateCreate(Schema):
    text_limits = {"body": 100000}
    kind: Literal["main", "addendum"]
    title: str = Field(min_length=2, max_length=120)
    body: str = Field(min_length=1, max_length=100000)


class TemplateEdit(Schema):
    text_limits = {"body": 100000}
    title: str = Field(min_length=2, max_length=120)
    body: str = Field(min_length=1, max_length=100000)
    active: bool
    version: int = Field(ge=1)


class Content(Schema):
    text_limits = {"body": 100000}
    title: str = Field(min_length=2, max_length=120)
    body: str | None = Field(default=None, min_length=1, max_length=100000)
    template_revision_id: str | None = None
    start_at: AwareDatetime
    end_at: AwareDatetime | None = None
    details: dict | None = None

    @model_validator(mode="after")
    def interval(self):
        self.start_at = self.start_at.astimezone(timezone.utc)
        if self.end_at:
            self.end_at = self.end_at.astimezone(timezone.utc)
            if self.end_at <= self.start_at:
                raise ValueError("Thời gian kết thúc phải sau bắt đầu.")
        return self


class Create(Content):
    code: str | None = Field(default=None, max_length=80)
    employee_id: str
    kind: Literal["main", "addendum"]
    parent_id: str | None = None


class Edit(Content):
    version: int = Field(ge=1)
    reason: str = Field(min_length=3, max_length=500)


class Decision(Schema):
    version: int = Field(ge=1)
    reason: str = Field(min_length=3, max_length=500)


def template_dict(db, row):
    revision = db.scalar(
        select(m.ContractTemplateRevision).where(
            m.ContractTemplateRevision.template_id == row.id,
            m.ContractTemplateRevision.revision == row.version,
        )
    )
    return {
        "id": row.id,
        "kind": row.kind,
        "active": row.active,
        "version": row.version,
        "revision_id": revision.id,
        "title": revision.title,
        "body": revision.body,
    }


def revision_for(db, row, number):
    revision = db.scalar(
        select(m.ContractRevision).where(
            m.ContractRevision.contract_id == row.id,
            m.ContractRevision.revision == number,
        )
    )
    if not revision:
        raise HTTPException(404, "Không tìm thấy phiên bản hợp đồng.")
    return revision


def access(db, user, cid):
    row = svc.scoped(db, m.EmploymentContract, cid, user.branch_id)
    if user.role != "owner" and (
        row.employee_id != own_employee(db, user).id or row.active_revision is None
    ):
        raise HTTPException(404, "Không tìm thấy hợp đồng.")
    return row


def version_access(db, user, row, number):
    if user.role != "owner" and not db.scalar(
        select(m.ContractEvent.id).where(
            m.ContractEvent.contract_id == row.id,
            m.ContractEvent.revision == number,
            m.ContractEvent.action == "publish",
        )
    ):
        raise HTTPException(404, "Không tìm thấy phiên bản hợp đồng.")
    return revision_for(db, row, number)


def revision_dict(revision):
    return {
        key: getattr(revision, key)
        for key in (
            "id",
            "revision",
            "title",
            "body",
            "details",
            "start_at",
            "end_at",
            "template_revision_id",
            "created_at",
        )
    }


def contract_dict(db, user, row):
    number = row.latest_revision if user.role == "owner" else row.active_revision
    content = revision_for(db, row, number)
    return {
        "id": row.id,
        "code": row.code,
        "employee_id": row.employee_id,
        "employee_name": db.get(m.Employee, row.employee_id).name,
        "kind": row.kind,
        "parent_id": row.parent_id,
        "latest_revision": row.latest_revision
        if user.role == "owner"
        else row.active_revision,
        "active_revision": row.active_revision,
        "ended": row.ended,
        "version": row.version,
        "title": content.title,
        "start_at": content.start_at,
        "end_at": content.end_at,
        "details": content.details,
    }


def record(db, user, row, action, reason):
    db.add(
        m.ContractEvent(
            contract_id=row.id,
            revision=(row.active_revision or row.latest_revision)
            if action == "end"
            else row.latest_revision,
            actor_id=user.id,
            action=action,
            reason=reason,
            version=row.version,
        )
    )
    svc.audit(db, user, "contract." + action, row.id)


def append_revision(db, user, row, data):
    template_version = None
    if data.template_revision_id:
        template_version = db.get(m.ContractTemplateRevision, data.template_revision_id)
        if not template_version:
            raise HTTPException(404, "Không tìm thấy phiên bản mẫu.")
        template = svc.scoped(
            db, m.ContractTemplate, template_version.template_id, user.branch_id
        )
        if template.kind != row.kind or (
            not template.active and row.latest_revision == 1
        ):
            raise HTTPException(422, "Chọn mẫu đang dùng đúng loại hợp đồng.")
    body = (
        data.body
        if data.body is not None
        else template_version.body
        if template_version
        else None
    )
    if not body:
        raise HTTPException(422, "Nhập nội dung hoặc chọn phiên bản mẫu hợp lệ.")
    db.add(
        m.ContractRevision(
            contract_id=row.id,
            revision=row.latest_revision,
            title=data.title,
            body=body,
            details=data.details
            if data.details is not None
            else (
                revision_for(db, row, row.latest_revision - 1).details
                if row.latest_revision > 1
                else {}
            ),
            start_at=data.start_at,
            end_at=data.end_at,
            template_revision_id=data.template_revision_id,
            actor_id=user.id,
        )
    )
    db.flush()


def contained(child, parent):
    return child.start_at >= parent.start_at and (
        parent.end_at is None
        or (child.end_at is not None and child.end_at <= parent.end_at)
    )


@router.get("/contract-templates")
def templates(user=Depends(owner), db=Depends(get_db)):
    return [
        template_dict(db, row)
        for row in db.scalars(
            select(m.ContractTemplate)
            .where(m.ContractTemplate.branch_id == user.branch_id)
            .order_by(m.ContractTemplate.id)
        )
    ]


@router.post("/contract-templates", status_code=201)
def create_template(data: TemplateCreate, user=Depends(owner), db=Depends(get_db)):
    svc.lock_branch(db, user)
    row = m.ContractTemplate(branch_id=user.branch_id, kind=data.kind)
    db.add(row)
    db.flush()
    db.add(
        m.ContractTemplateRevision(
            template_id=row.id,
            revision=1,
            title=data.title,
            body=data.body,
            actor_id=user.id,
        )
    )
    db.flush()
    svc.audit(db, user, "contract.template.create", row.id)
    return template_dict(db, row)


@router.put("/contract-templates/{tid}")
def edit_template(
    tid: str, data: TemplateEdit, user=Depends(owner), db=Depends(get_db)
):
    svc.lock_branch(db, user)
    row = svc.scoped(db, m.ContractTemplate, tid, user.branch_id)
    svc.expected(row.version, data.version)
    row.version += 1
    row.active = data.active
    db.add(
        m.ContractTemplateRevision(
            template_id=row.id,
            revision=row.version,
            title=data.title,
            body=data.body,
            actor_id=user.id,
        )
    )
    db.flush()
    svc.audit(db, user, "contract.template.revise", row.id)
    return template_dict(db, row)


@router.get("/contract-templates/{tid}/versions")
def template_versions(tid: str, user=Depends(owner), db=Depends(get_db)):
    svc.scoped(db, m.ContractTemplate, tid, user.branch_id)
    return [
        {
            "id": version.id,
            "revision": version.revision,
            "title": version.title,
            "body": version.body,
            "created_at": version.created_at,
        }
        for version in db.scalars(
            select(m.ContractTemplateRevision)
            .where(m.ContractTemplateRevision.template_id == tid)
            .order_by(m.ContractTemplateRevision.revision.desc())
        )
    ]


@router.get("/contracts")
def contracts(
    page: int = Query(1, ge=1),
    q: str = Query("", max_length=120),
    employee_id: str | None = None,
    user=Depends(actor),
    db=Depends(get_db),
):
    query = (
        select(m.EmploymentContract)
        .join(m.Employee, m.Employee.id == m.EmploymentContract.employee_id)
        .where(m.EmploymentContract.branch_id == user.branch_id)
    )
    if user.role != "owner":
        query = query.where(
            m.EmploymentContract.employee_id == own_employee(db, user).id,
            m.EmploymentContract.active_revision.is_not(None),
        )
    if q:
        query = query.where(
            m.Employee.name.icontains(q, autoescape=True)
            | m.Employee.code.icontains(q, autoescape=True)
        )
    if employee_id:
        query = query.where(m.EmploymentContract.employee_id == employee_id)
    total = db.scalar(select(func.count()).select_from(query.subquery()))
    rows = db.scalars(
        query.order_by(m.EmploymentContract.created_at.desc(), m.EmploymentContract.id)
        .offset((page - 1) * 30)
        .limit(30)
    )
    return {"items": [contract_dict(db, user, row) for row in rows], "total": total}


@router.post("/contracts", status_code=201)
def create(data: Create, user=Depends(owner), db=Depends(get_db)):
    svc.lock_branch(db, user)
    if data.code and db.scalar(
        select(m.EmploymentContract.id).where(
            m.EmploymentContract.branch_id == user.branch_id,
            m.EmploymentContract.code == data.code,
        )
    ):
        raise HTTPException(409, "Mã hợp đồng đã tồn tại trong chi nhánh.")
    employee = svc.scoped(db, m.Employee, data.employee_id, user.branch_id)
    if not employee.active:
        raise HTTPException(422, "Chọn nhân viên đang làm việc.")
    if (data.kind == "addendum") != bool(data.parent_id):
        raise HTTPException(422, "Phụ lục cần hợp đồng chính.")
    if data.parent_id:
        parent = svc.scoped(db, m.EmploymentContract, data.parent_id, user.branch_id)
        if parent.kind != "main" or parent.employee_id != employee.id or parent.ended:
            raise HTTPException(422, "Chọn hợp đồng chính của cùng nhân viên.")
    row = m.EmploymentContract(
        branch_id=user.branch_id,
        employee_id=employee.id,
        kind=data.kind,
        parent_id=data.parent_id,
        code=data.code or None,
    )
    db.add(row)
    db.flush()
    append_revision(db, user, row, data)
    record(db, user, row, "draft", "Tạo bản nháp")
    return contract_dict(db, user, row)


@router.post("/contracts/{cid}/revisions")
def revise(cid: str, data: Edit, user=Depends(owner), db=Depends(get_db)):
    svc.lock_branch(db, user)
    row = svc.scoped(db, m.EmploymentContract, cid, user.branch_id)
    svc.expected(row.version, data.version)
    if row.ended:
        raise HTTPException(409, "Hợp đồng đã kết thúc.")
    row.latest_revision += 1
    row.version += 1
    append_revision(db, user, row, data)
    record(db, user, row, "draft", data.reason)
    return contract_dict(db, user, row)


@router.get("/contracts/{cid}")
def detail(cid: str, user=Depends(actor), db=Depends(get_db)):
    row = access(db, user, cid)
    versions = select(m.ContractRevision).where(m.ContractRevision.contract_id == cid)
    if user.role != "owner":
        versions = versions.where(
            m.ContractRevision.revision.in_(
                select(m.ContractEvent.revision).where(
                    m.ContractEvent.contract_id == cid,
                    m.ContractEvent.action == "publish",
                )
            )
        )
    published = set(
        db.scalars(
            select(m.ContractEvent.revision).where(
                m.ContractEvent.contract_id == cid, m.ContractEvent.action == "publish"
            )
        )
    )
    events = select(m.ContractEvent).where(m.ContractEvent.contract_id == cid)
    if user.role != "owner":
        events = events.where(m.ContractEvent.action.in_(["publish", "end"]))
    return {
        **contract_dict(db, user, row),
        "revisions": [
            {**revision_dict(version), "published": version.revision in published}
            for version in db.scalars(
                versions.order_by(m.ContractRevision.revision.desc())
            )
        ],
        "events": [
            {
                "action": event.action,
                "reason": event.reason,
                "revision": event.revision,
                "created_at": event.created_at,
            }
            for event in db.scalars(events.order_by(m.ContractEvent.version.desc()))
        ],
    }


@router.get("/contracts/{cid}/versions/{number}/export")
def export(cid: str, number: int, user=Depends(actor), db=Depends(get_db)):
    row = access(db, user, cid)
    version = version_access(db, user, row, number)
    return {
        "filename": f"hop-dong-{row.id[:8]}-v{number}.txt",
        "content": f"{version.title}\nPhiên bản {number}\nTừ: {version.start_at.isoformat()}\nĐến (không bao gồm): {version.end_at.isoformat() if version.end_at else 'Không thời hạn'}\n\n{version.body}",
    }


@router.post("/contracts/{cid}/publish")
def publish(cid: str, data: Decision, user=Depends(owner), db=Depends(get_db)):
    svc.lock_branch(db, user)
    row = svc.scoped(db, m.EmploymentContract, cid, user.branch_id)
    svc.expected(row.version, data.version)
    if row.ended or row.latest_revision == row.active_revision:
        raise HTTPException(409, "Không còn bản nháp để phát hành.")
    version = revision_for(db, row, row.latest_revision)
    if row.parent_id:
        parent = db.get(m.EmploymentContract, row.parent_id)
        if (
            parent.ended
            or parent.active_revision is None
            or not contained(version, revision_for(db, parent, parent.active_revision))
        ):
            raise HTTPException(
                409, "Phụ lục cần nằm trong kỳ của hợp đồng chính đã phát hành."
            )
    else:
        for child in db.scalars(
            select(m.EmploymentContract).where(
                m.EmploymentContract.parent_id == row.id,
                m.EmploymentContract.ended.is_(False),
                m.EmploymentContract.active_revision.is_not(None),
            )
        ):
            if not contained(revision_for(db, child, child.active_revision), version):
                raise HTTPException(
                    409, "Kỳ hợp đồng mới không bao gồm phụ lục đang có hiệu lực."
                )
    row.active_revision = row.latest_revision
    row.version += 1
    record(db, user, row, "publish", data.reason)
    svc.notify(db, row.employee_id, "Hợp đồng có phiên bản nội bộ mới.")
    return contract_dict(db, user, row)


@router.post("/contracts/{cid}/end")
def end(cid: str, data: Decision, user=Depends(owner), db=Depends(get_db)):
    svc.lock_branch(db, user)
    row = svc.scoped(db, m.EmploymentContract, cid, user.branch_id)
    svc.expected(row.version, data.version)
    if row.ended:
        raise HTTPException(409, "Hợp đồng đã kết thúc.")
    if db.scalar(
        select(m.EmploymentContract.id).where(
            m.EmploymentContract.parent_id == row.id,
            m.EmploymentContract.ended.is_(False),
        )
    ):
        raise HTTPException(
            409, "Kết thúc các phụ lục trước khi kết thúc hợp đồng chính."
        )
    row.ended = True
    row.version += 1
    record(db, user, row, "end", data.reason)
    return contract_dict(db, user, row)
