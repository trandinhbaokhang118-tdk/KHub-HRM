"""Branch-scoped classifications; archived references remain readable."""

from typing import Literal
from fastapi import APIRouter, Depends, HTTPException, Query
from pydantic import Field
from sqlalchemy import select, func
from . import models as m, services as svc
from .db import get_db
from .schemas import Schema
from .security import manager, owner
from .profiles import snapshot, record
from .authorization import expand_permissions
from .access_roles import RoleCreate, RoleEdit, create_role, edit_role, role_dict

router = APIRouter(prefix="/api/v1/catalog")
Kind = Literal["position", "level", "area"]


class Create(Schema):
    kind: Kind
    name: str = Field(min_length=2, max_length=80)
    description: str = Field(default="", max_length=1000)
    active: bool = Field(default=True, strict=True)
    permissions: list[str] | None = Field(default=None, max_length=40)
    role_version: int | None = Field(default=None, ge=1)


class Edit(Create):
    version: int = Field(ge=1)
    active: bool = Field(strict=True)
    reason: str = Field(min_length=3, max_length=500)


class Classification(Schema):
    version: int = Field(ge=1)
    position_id: str | None = None
    level_id: str | None = None
    area_id: str | None = None
    reason: str = Field(min_length=3, max_length=500)


def output(db, row):
    field = getattr(m.Employee, row.kind + "_id")
    count = db.scalar(
        select(func.count())
        .select_from(m.Employee)
        .where(m.Employee.branch_id == row.branch_id, field == row.id)
    )
    return {
        **{
            k: getattr(row, k)
            for k in ("id", "kind", "name", "description", "active", "version")
        },
        "employee_count": count,
        "web_access": row.web_access,
        "access_role": role_dict(db.get(m.BranchAccessRole, row.access_role_id))
        if row.access_role_id
        else None,
    }


@router.get("")
def entries(
    kind: Kind,
    q: str = Query("", max_length=120),
    page: int = Query(1, ge=1),
    page_size: int = Query(30, ge=1, le=100),
    active: bool | None = None,
    user=Depends(manager),
    db=Depends(get_db),
):
    query = select(m.CatalogEntry).where(
        m.CatalogEntry.branch_id == user.branch_id, m.CatalogEntry.kind == kind
    )
    if active is not None:
        query = query.where(m.CatalogEntry.active == active)
    if q:
        query = query.where(m.CatalogEntry.name.icontains(q, autoescape=True))
    total = db.scalar(select(func.count()).select_from(query.subquery()))
    rows = db.scalars(
        query.order_by(
            m.CatalogEntry.active.desc(), m.CatalogEntry.name, m.CatalogEntry.id
        )
        .offset((page - 1) * page_size)
        .limit(page_size)
    ).all()
    return {"items": [output(db, row) for row in rows], "total": total}


@router.post("", status_code=201)
def create(data: Create, user=Depends(owner), db=Depends(get_db)):
    svc.lock_branch(db, user)
    row = m.CatalogEntry(
        branch_id=user.branch_id,
        **data.model_dump(exclude={"permissions", "role_version"}),
    )
    save_position_role(db, user, row, data, "Tạo chức vụ và mẫu quyền")
    db.add(row)
    db.flush()
    svc.audit(db, user, "catalog.create", row.id)
    return output(db, row)


@router.put("/{cid}")
def edit(cid: str, data: Edit, user=Depends(owner), db=Depends(get_db)):
    branch = svc.lock_branch(db, user)
    row = svc.scoped(db, m.CatalogEntry, cid, user.branch_id)
    svc.expected(row.version, data.version)
    if data.kind != row.kind:
        raise HTTPException(422, "Không chuyển loại danh mục đã lưu.")
    if row.kind == "position" and data.name != row.name:
        for emp in db.scalars(
            select(m.Employee).where(
                m.Employee.branch_id == user.branch_id, m.Employee.position_id == row.id
            )
        ).all():
            before = snapshot(emp)
            emp.position = data.name
            emp.version += 1
            record(db, user, emp, before, data.reason)
        branch.revision += 1
    save_position_role(db, user, row, data, data.reason)
    row.name, row.description, row.active = data.name, data.description, data.active
    row.version += 1
    svc.audit(db, user, "catalog.update", row.id)
    db.flush()
    return output(db, row)


@router.put("/employees/{eid}")
def classify(eid: str, data: Classification, user=Depends(owner), db=Depends(get_db)):
    branch = svc.lock_branch(db, user)
    emp = svc.scoped(db, m.Employee, eid, user.branch_id)
    if emp.user_id and db.get(m.User, emp.user_id).role != "employee":
        raise HTTPException(403, "Không thay đổi hồ sơ tài khoản đặc quyền.")
    svc.expected(emp.version, data.version)
    before = snapshot(emp)
    previous_position_id = emp.position_id
    for kind in ("position", "level", "area"):
        field = kind + "_id"
        cid = getattr(data, field)
        if cid:
            row = svc.scoped(db, m.CatalogEntry, cid, user.branch_id)
            if row.kind != kind or (not row.active and getattr(emp, field) != cid):
                raise HTTPException(422, "Danh mục khác loại hoặc đã ngừng sử dụng.")
            if kind == "position":
                emp.position = row.name
        setattr(emp, field, cid)
    if emp.position_id != previous_position_id:
        svc.preserve_published(db, branch)
    emp.version += 1
    branch.revision += 1
    record(db, user, emp, before, data.reason)
    svc.audit(db, user, "employee.classification", emp.id)
    return svc.employee_dict(db, emp)


def save_position_role(db, user, row, data, reason):
    if data.permissions is None:
        if not row.access_role_id:
            return
        current_role = db.get(m.BranchAccessRole, row.access_role_id)
        data = data.model_copy(
            update={
                "permissions": current_role.permissions if row.web_access else [],
            }
        )
    if data.kind != "position":
        raise HTTPException(422, "Chỉ chức vụ có mẫu quyền truy cập.")
    permissions = expand_permissions(data.permissions) if data.permissions else []
    row.web_access = bool(permissions)
    role = (
        db.get(m.BranchAccessRole, row.access_role_id) if row.access_role_id else None
    )
    if role:
        if data.role_version is None:
            raise HTTPException(409, "Tải lại mẫu quyền trước khi cập nhật.")
        edit_role(
            role.id,
            RoleEdit(
                name=data.name,
                description=data.description,
                permissions=permissions or role.permissions,
                active=bool(permissions) and data.active,
                version=data.role_version,
                reason=reason,
            ),
            user,
            db,
        )
    elif permissions:
        created = create_role(
            RoleCreate(
                name=data.name,
                description=data.description,
                permissions=permissions,
                reason=reason,
            ),
            user,
            db,
        )
        row.access_role_id = created["id"]
        if not data.active:
            role = db.get(m.BranchAccessRole, created["id"])
            edit_role(
                role.id,
                RoleEdit(
                    name=data.name,
                    description=data.description,
                    permissions=permissions,
                    active=False,
                    version=role.version,
                    reason=reason,
                ),
                user,
                db,
            )


class Delete(Schema):
    version: int = Field(ge=1)
    reason: str = Field(min_length=5, max_length=500)


@router.delete("/{cid}")
def delete(cid: str, data: Delete, user=Depends(owner), db=Depends(get_db)):
    svc.lock_branch(db, user)
    row = svc.scoped(db, m.CatalogEntry, cid, user.branch_id)
    svc.expected(row.version, data.version)
    if row.kind != "position":
        raise HTTPException(422, "Chỉ hỗ trợ xóa chức vụ chưa sử dụng.")
    if output(db, row)["employee_count"]:
        raise HTTPException(
            409,
            "Chức vụ đang được gán cho nhân viên. Hãy ngừng hoạt động để giữ lịch sử.",
        )
    if row.access_role_id and db.scalar(
        select(m.BranchAccessGrant.id)
        .where(m.BranchAccessGrant.role_id == row.access_role_id)
        .limit(1)
    ):
        raise HTTPException(
            409, "Mẫu quyền đã có lịch sử cấp quyền. Hãy ngừng hoạt động chức vụ."
        )
    if db.scalar(
        select(m.Requirement.id).where(m.Requirement.position_id == cid).limit(1)
    ) or any(
        requirement.get("position_id") == cid
        for template in db.scalars(
            select(m.ShiftTemplate).where(m.ShiftTemplate.branch_id == row.branch_id)
        )
        for requirement in template.requirements
    ):
        raise HTTPException(409, "Chức vụ đang được sử dụng trong ca hoặc mẫu ca.")
    # Other historical references remain protected by their database foreign keys.
    role = (
        db.get(m.BranchAccessRole, row.access_role_id) if row.access_role_id else None
    )
    svc.audit(db, user, "catalog.delete", row.id)
    db.delete(row)
    db.flush()
    if role:
        # Access templates/events are immutable identities: archive, never delete.
        edit_role(
            role.id,
            RoleEdit(
                name=f"[Đã xóa] {role.name[:55]} ({role.id[:8]})",
                description=role.description,
                permissions=role.permissions,
                active=False,
                version=role.version,
                reason=data.reason,
            ),
            user,
            db,
        )
    return {"deleted": True}
