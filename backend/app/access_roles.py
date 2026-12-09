"""Owner-controlled delegated roles. No financial or platform role escalation."""

from fastapi import APIRouter, Depends, HTTPException, Query
from fastapi.encoders import jsonable_encoder
from pydantic import Field
from sqlalchemy import select, func

from . import models as m, services as svc
from .authorization import (
    PERMISSIONS,
    DEPENDENCIES,
    DEPARTMENT_PERMISSIONS,
    expand_permissions,
    resolve_access,
)
from .db import get_db
from .schemas import Schema
from .security import owner

router = APIRouter(prefix="/api/v1/access")


class RoleCreate(Schema):
    name: str = Field(min_length=2, max_length=80)
    description: str = Field(default="", max_length=1000)
    permissions: list[str] = Field(min_length=1, max_length=40)
    reason: str = Field(min_length=5, max_length=500)


class RoleEdit(RoleCreate):
    version: int = Field(ge=1)
    active: bool = Field(strict=True)


class GrantCreate(Schema):
    user_id: str
    role_id: str
    department_id: str | None = None
    replace_legacy: bool = Field(default=False, strict=True)
    reason: str = Field(min_length=5, max_length=500)


class GrantEdit(Schema):
    version: int = Field(ge=1)
    active: bool = Field(strict=True)
    reason: str = Field(min_length=5, max_length=500)


def role_dict(row):
    return {
        "permissions": expand_permissions(row.permissions),
        **{
            key: getattr(row, key)
            for key in ("id", "name", "description", "active", "version")
        },
    }


def grant_dict(db, row):
    role, account = db.get(m.BranchAccessRole, row.role_id), db.get(m.User, row.user_id)
    employee = db.scalar(select(m.Employee).where(m.Employee.user_id == row.user_id))
    dept = db.get(m.Department, row.department_id) if row.department_id else None
    access, legacy = resolve_access(db, account, row.branch_id)
    return {
        **{
            key: getattr(row, key)
            for key in (
                "id",
                "role_id",
                "user_id",
                "department_id",
                "active",
                "version",
                "updated_at",
            )
        },
        "role_name": role.name,
        "name": employee.name if employee else account.name,
        "employee_code": employee.code if employee else None,
        "department_name": dept.name if dept else None,
        "effective": bool(
            row.active
            and role.active
            and account.active
            and (not dept or dept.active)
            and access
        ),
        "legacy_management": legacy,
    }


def event(db, user, kind, row, reason, payload):
    db.add(
        m.BranchAccessEvent(
            branch_id=user.branch_id,
            entity_kind=kind,
            entity_id=row.id,
            version=row.version,
            actor_id=user.id,
            reason=reason,
            snapshot=jsonable_encoder(payload),
        )
    )
    svc.audit(db, user, "access." + kind + ".version", row.id)
    db.flush()


def eligible_account(db, user, uid):
    account = db.get(m.User, uid)
    emp = db.scalar(select(m.Employee).where(m.Employee.user_id == uid))
    ownership = db.get(m.BranchOwnership, emp.branch_id) if emp else None
    home = db.get(m.Branch, emp.branch_id) if emp else None
    branch = db.get(m.Branch, user.branch_id)
    if (
        not account
        or not account.active
        or account.role != "employee"
        or not emp
        or not emp.active
        or not home
        or not home.active
        or not ownership
        or ownership.user_id != user.id
        or home.organization_id != branch.organization_id
    ):
        raise HTTPException(
            422, "Chọn nhân viên đang hoạt động trong doanh nghiệp thuộc quyền sở hữu."
        )
    return account


def validate_department(db, user, role, did):
    if did:
        dept = db.get(m.Department, did)
        branch = db.get(m.Branch, user.branch_id)
        if (
            not dept
            or not dept.active
            or dept.organization_id != branch.organization_id
        ):
            raise HTTPException(
                422, "Bộ phận không thuộc doanh nghiệp đang chọn hoặc đã ngừng dùng."
            )
        if not set(role.permissions) <= DEPARTMENT_PERMISSIONS:
            raise HTTPException(
                422, "Vai trò có quyền cần toàn cơ sở; không thể gán giới hạn bộ phận."
            )


@router.get("/permissions")
def permission_catalog(user=Depends(owner)):
    return [
        {
            "code": code,
            "group": info[0],
            "label": info[1],
            "department_supported": info[2],
            "dependencies": sorted(DEPENDENCIES.get(code, set())),
        }
        for code, info in PERMISSIONS.items()
    ]


@router.get("/roles")
def roles(page: int = Query(1, ge=1), user=Depends(owner), db=Depends(get_db)):
    query = select(m.BranchAccessRole).where(
        m.BranchAccessRole.branch_id == user.branch_id
    )
    total = db.scalar(select(func.count()).select_from(query.subquery()))
    rows = db.scalars(
        query.order_by(
            m.BranchAccessRole.active.desc(),
            m.BranchAccessRole.name,
            m.BranchAccessRole.id,
        )
        .offset((page - 1) * 30)
        .limit(30)
    ).all()
    return {"items": [role_dict(row) for row in rows], "total": total}


@router.post("/roles", status_code=201)
def create_role(data: RoleCreate, user=Depends(owner), db=Depends(get_db)):
    svc.lock_branch(db, user)
    row = m.BranchAccessRole(
        branch_id=user.branch_id,
        name=data.name,
        description=data.description,
        permissions=expand_permissions(data.permissions),
    )
    db.add(row)
    db.flush()
    event(db, user, "role", row, data.reason, role_dict(row))
    return role_dict(row)


@router.put("/roles/{rid}")
def edit_role(rid: str, data: RoleEdit, user=Depends(owner), db=Depends(get_db)):
    svc.lock_branch(db, user)
    row = svc.scoped(db, m.BranchAccessRole, rid, user.branch_id)
    svc.expected(row.version, data.version)
    permissions = expand_permissions(data.permissions)
    if (
        data.active
        and not set(permissions) <= DEPARTMENT_PERMISSIONS
        and db.scalar(
            select(m.BranchAccessGrant.id)
            .where(
                m.BranchAccessGrant.role_id == row.id,
                m.BranchAccessGrant.active.is_(True),
                m.BranchAccessGrant.department_id.is_not(None),
            )
            .limit(1)
        )
    ):
        raise HTTPException(
            409, "Thu hồi các phân công bộ phận trước khi thêm quyền toàn cơ sở."
        )
    row.name, row.description, row.permissions, row.active = (
        data.name,
        data.description,
        permissions,
        data.active,
    )
    row.version += 1
    event(db, user, "role", row, data.reason, role_dict(row))
    return role_dict(row)


@router.get("/grants")
def grants(page: int = Query(1, ge=1), user=Depends(owner), db=Depends(get_db)):
    query = select(m.BranchAccessGrant).where(
        m.BranchAccessGrant.branch_id == user.branch_id
    )
    total = db.scalar(select(func.count()).select_from(query.subquery()))
    rows = db.scalars(
        query.order_by(
            m.BranchAccessGrant.active.desc(),
            m.BranchAccessGrant.updated_at.desc(),
            m.BranchAccessGrant.id,
        )
        .offset((page - 1) * 30)
        .limit(30)
    ).all()
    legacy = db.execute(
        select(m.BranchManagement, m.User.name)
        .join(m.User, m.User.id == m.BranchManagement.user_id)
        .where(
            m.BranchManagement.branch_id == user.branch_id,
            m.BranchManagement.active.is_(True),
        )
    ).all()
    return {
        "items": [grant_dict(db, row) for row in rows],
        "total": total,
        "legacy": [
            {"user_id": g.user_id, "name": name, "version": g.version}
            for g, name in legacy
        ],
    }


@router.post("/grants", status_code=201)
def create_grant(data: GrantCreate, user=Depends(owner), db=Depends(get_db)):
    svc.lock_branch(db, user)
    eligible_account(db, user, data.user_id)
    role = svc.scoped(db, m.BranchAccessRole, data.role_id, user.branch_id)
    if not role.active:
        raise HTTPException(422, "Vai trò đã ngừng sử dụng.")
    validate_department(db, user, role, data.department_id)
    legacy = db.get(m.BranchManagement, (user.branch_id, data.user_id))
    if legacy and legacy.active:
        if not data.replace_legacy:
            raise HTTPException(
                409, "Người này còn toàn quyền quản lý cũ; cần xác nhận thay quyền đó."
            )
        legacy.active = False
        legacy.version += 1
        legacy.granted_by = user.id
        legacy.updated_at = m.now()
        svc.audit(db, user, "management.revoke", data.user_id)
    row = m.BranchAccessGrant(
        branch_id=user.branch_id,
        role_id=role.id,
        user_id=data.user_id,
        department_id=data.department_id,
        granted_by=user.id,
    )
    db.add(row)
    db.flush()
    event(db, user, "grant", row, data.reason, grant_dict(db, row))
    return grant_dict(db, row)


@router.put("/grants/{gid}")
def edit_grant(gid: str, data: GrantEdit, user=Depends(owner), db=Depends(get_db)):
    svc.lock_branch(db, user)
    row = svc.scoped(db, m.BranchAccessGrant, gid, user.branch_id)
    svc.expected(row.version, data.version)
    if data.active:
        eligible_account(db, user, row.user_id)
        role = db.get(m.BranchAccessRole, row.role_id)
        if not role.active:
            raise HTTPException(422, "Vai trò đã ngừng sử dụng.")
        validate_department(db, user, role, row.department_id)
        legacy = db.get(m.BranchManagement, (user.branch_id, row.user_id))
        if legacy and legacy.active:
            raise HTTPException(
                409, "Thu hồi quyền quản lý cũ trước khi bật phân quyền hạn chế."
            )
    row.active = data.active
    row.version += 1
    row.granted_by = user.id
    row.updated_at = m.now()
    event(db, user, "grant", row, data.reason, grant_dict(db, row))
    return grant_dict(db, row)


@router.get("/{kind}/{eid}/history")
def history(
    kind: str,
    eid: str,
    page: int = Query(1, ge=1),
    user=Depends(owner),
    db=Depends(get_db),
):
    model = {"role": m.BranchAccessRole, "grant": m.BranchAccessGrant}.get(kind)
    if not model:
        raise HTTPException(404, "Không tìm thấy danh mục quyền.")
    svc.scoped(db, model, eid, user.branch_id)
    return [
        {
            "version": r.version,
            "reason": r.reason,
            "snapshot": r.snapshot,
            "created_at": r.created_at,
            "actor_name": name,
        }
        for r, name in db.execute(
            select(m.BranchAccessEvent, m.User.name)
            .join(m.User, m.User.id == m.BranchAccessEvent.actor_id)
            .where(
                m.BranchAccessEvent.branch_id == user.branch_id,
                m.BranchAccessEvent.entity_kind == kind,
                m.BranchAccessEvent.entity_id == eid,
            )
            .order_by(m.BranchAccessEvent.version.desc())
            .offset((page - 1) * 30)
            .limit(30)
        ).all()
    ]
