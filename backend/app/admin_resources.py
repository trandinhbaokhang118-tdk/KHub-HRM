"""Explicit platform metadata CRUD and branch-scoped access administration."""

from typing import Literal

from fastapi import APIRouter, Depends, HTTPException, Query
from pydantic import Field
from sqlalchemy import select, func, update
from sqlalchemy.orm import aliased

from . import models as m, services as svc
from .admin_operations import platform_admin, account_metadata
from .authorization import PERMISSIONS, expand_permissions
from .access_roles import role_dict, grant_dict
from .db import get_db
from .schemas import Schema
from .security import hash_password, require_live_session

router = APIRouter(prefix="/api/v1/admin", tags=["Platform resources"])


class Reason(Schema):
    reason: str = Field(min_length=5, max_length=50)


class EmployeeCreate(Reason):
    branch_id: str
    name: str = Field(min_length=2, max_length=120)
    login: str = Field(min_length=3, max_length=120, pattern=r"^[A-Za-z0-9._@+\-]+$")
    password: str = Field(min_length=12, max_length=128)


class AccountEdit(Reason):
    name: str = Field(min_length=2, max_length=120)
    version: int = Field(strict=True, ge=1)


class BranchCreate(Reason):
    organization_id: str
    name: str = Field(min_length=2, max_length=120)
    address: str = Field(default="", max_length=240)


class BranchDelete(Reason):
    version: int = Field(strict=True, ge=1)
    reason: str = Field(min_length=5, max_length=50, pattern=r"\S")


class BranchEdit(Reason):
    name: str = Field(min_length=2, max_length=120)
    address: str = Field(default="", max_length=240)
    version: int = Field(strict=True, ge=1)


class RoleWrite(Reason):
    name: str = Field(min_length=2, max_length=80)
    permissions: list[str] = Field(min_length=1, max_length=40)
    version: int = Field(strict=True, ge=0)
    active: bool = Field(default=True, strict=True)


class GrantWrite(Reason):
    user_id: str
    role_id: str
    version: int = Field(strict=True, ge=0)
    active: bool = Field(strict=True)
    replace_legacy: bool = Field(default=False, strict=True)


def lock_operator(db, user, target_id=None):
    ids = [user.id] + ([target_id] if target_id else [])
    rows = {
        r.id: r
        for r in db.scalars(
            select(m.User)
            .where(m.User.id.in_(ids))
            .order_by(m.User.id)
            .with_for_update()
            .execution_options(populate_existing=True)
        )
    }
    operator = rows[user.id]
    if not operator.active or operator.role != "admin":
        raise HTTPException(403, "Quyền quản trị đã thay đổi.")
    require_live_session(db, user)
    return rows.get(target_id)


def lock_branch(db, bid):
    branch = db.scalar(
        select(m.Branch)
        .where(m.Branch.id == bid, m.Branch.deleted_at.is_(None))
        .with_for_update()
        .execution_options(populate_existing=True)
    )
    if not branch:
        raise HTTPException(404, "Không tìm thấy cơ sở.")
    return branch


def audit(db, user, bid, action, resource_id, reason):
    # The existing Audit action column is 80 characters; reasons are capped at
    # 50 and the longest prefix is 25. Permission changes also store snapshots.
    db.add(
        m.Audit(
            branch_id=bid,
            actor_id=user.id,
            action=action + ":" + reason,
            resource_id=resource_id,
        )
    )


@router.post("/accounts", status_code=201)
def create_employee(
    data: EmployeeCreate, user=Depends(platform_admin), db=Depends(get_db)
):
    branch = lock_branch(db, data.branch_id)
    lock_operator(db, user)
    if (
        not branch.active
        or not branch.organization_id
        or not db.get(m.Organization, branch.organization_id).active
    ):
        raise HTTPException(422, "Chọn cơ sở thuộc doanh nghiệp đang hoạt động.")
    from .subscription_payments import check_employee_capacity

    check_employee_capacity(db, branch, user)
    row = m.User(
        branch_id=branch.id,
        name=data.name,
        login=data.login.lower(),
        password_hash=hash_password(data.password),
        role="employee",
    )
    db.add(row)
    db.flush()
    db.add(
        m.Employee(
            branch_id=branch.id,
            user_id=row.id,
            name=data.name,
            code="ADM-" + row.id[:32],
        )
    )
    audit(db, user, branch.id, "admin.account.create", row.id, data.reason)
    return account_metadata(db, row)


@router.put("/accounts/{uid}")
def edit_account(
    uid: str, data: AccountEdit, user=Depends(platform_admin), db=Depends(get_db)
):
    target = lock_operator(db, user, uid)
    if not target or target.role != "employee":
        raise HTTPException(404, "Chỉ sửa tài khoản nhân viên tại đây.")
    svc.expected(target.admin_version, data.version)
    target.name = data.name
    target.admin_version += 1
    audit(db, user, target.branch_id, "admin.account.update", uid, data.reason)
    return account_metadata(db, target)


class RoleChange(Reason):
    branch_id: str = Field(min_length=1, max_length=36)
    version: int = Field(strict=True, ge=1)
    role: Literal["owner", "admin", "restore"]
    organization_name: str | None = Field(None, min_length=2, max_length=120)
    branch_name: str | None = Field(None, min_length=2, max_length=120)


@router.put("/accounts/{uid}/role")
def change_role(
    uid: str, data: RoleChange, user=Depends(platform_admin), db=Depends(get_db)
):
    if uid == user.id:
        raise HTTPException(403, "Không tự thay đổi quyền quản trị.")
    home = lock_branch(db, data.branch_id)
    target = lock_operator(db, user, uid)
    if not target or target.branch_id != home.id:
        raise HTTPException(404, "Tài khoản không thuộc cơ sở gốc đã chọn.")
    svc.expected(target.admin_version, data.version)
    from .workplaces import linked
    if linked(db, target):
        raise HTTPException(409, "Không chuyển vai trò toàn hệ thống qua một hồ sơ đa cơ sở.")
    old = target.role
    if not target.active:
        raise HTTPException(409, "Tài khoản đang bị khóa hoặc chưa kích hoạt.")
    if data.role == "restore":
        if old != "admin" or target.previous_role not in ("employee", "owner"):
            raise HTTPException(
                403, "Chỉ thu hồi quyền Admin đã cấp qua luồng nâng quyền."
            )
        target.role, target.previous_role = target.previous_role, None
    else:
        if old not in ("employee", "owner") or not home.active:
            raise HTTPException(
                409, "Vai trò hoặc cơ sở không đủ điều kiện nâng quyền."
            )
        if old == "employee" and not db.scalar(
            select(m.Employee.id).where(
                m.Employee.branch_id == home.id,
                m.Employee.user_id == uid,
                m.Employee.active.is_(True),
            )
        ):
            raise HTTPException(
                409, "Cần hồ sơ nhân viên đang hoạt động tại cơ sở gốc."
            )
        if data.role == "owner":
            if old != "employee" or not data.organization_name or not data.branch_name:
                raise HTTPException(422, "Cần nhân viên, tên thương hiệu và cơ sở mới.")
            org = m.Organization(owner_id=uid, name=data.organization_name)
            db.add(org)
            db.flush()
            branch = m.Branch(
                name=data.branch_name, organization_id=org.id, demo=home.demo
            )
            db.add(branch)
            db.flush()
            db.add(m.BranchOwnership(branch_id=branch.id, user_id=uid))
            target.branch_id = branch.id
        else:
            target.previous_role = old
        target.role = data.role
    target.admin_version += 1
    target.mfa_pending = target.mfa_pending_until = None
    db.execute(
        update(m.AuthSession).where(m.AuthSession.user_id == uid).values(revoked=True)
    )
    audit(db, user, home.id, f"role.{old}.{target.role}", uid, data.reason)
    db.flush()
    return account_metadata(db, target)


@router.post("/branches", status_code=201)
def create_branch(data: BranchCreate, user=Depends(platform_admin), db=Depends(get_db)):
    org = db.scalar(
        select(m.Organization)
        .where(m.Organization.id == data.organization_id)
        .with_for_update()
    )
    if not org or not org.active:
        raise HTTPException(422, "Chọn doanh nghiệp đang hoạt động.")
    owner = lock_operator(db, user, org.owner_id)
    if not owner or not owner.active or owner.role != "owner":
        raise HTTPException(422, "Chủ doanh nghiệp chưa hoạt động.")
    row = m.Branch(
        name=data.name,
        address=data.address,
        organization_id=org.id,
        demo=db.get(m.Branch, owner.branch_id).demo,
    )
    db.add(row)
    db.flush()
    db.add(m.BranchOwnership(branch_id=row.id, user_id=owner.id))
    audit(db, user, row.id, "admin.branch.create", row.id, data.reason)
    return {"id": row.id}


@router.delete("/branches/{bid}")
def delete_branch(
    bid: str, data: BranchDelete, user=Depends(platform_admin), db=Depends(get_db)
):
    row = lock_branch(db, bid)
    lock_operator(db, user)
    svc.expected(row.revision, data.version)
    if row.active:
        raise HTTPException(409, "Hãy khóa cơ sở trước khi xóa.")
    row.deleted_at = m.now()
    row.revision += 1
    audit(db, user, bid, "admin.branch.delete", bid, data.reason.strip())
    return {"ok": True, "version": row.revision}


@router.put("/branches/{bid}")
def edit_branch(
    bid: str, data: BranchEdit, user=Depends(platform_admin), db=Depends(get_db)
):
    row = lock_branch(db, bid)
    lock_operator(db, user)
    svc.expected(row.revision, data.version)
    if row.onboarding_pending:
        raise HTTPException(
            409, "Chủ cơ sở cần hoàn tất thiết lập địa chỉ trước khi sửa tại đây."
        )
    row.name, row.address = data.name, data.address
    if row.address != ", ".join([row.address_detail, row.ward, row.province]):
        row.address_detail = row.ward = row.province = ""
    row.revision += 1
    audit(db, user, bid, "admin.branch.update", bid, data.reason)
    return {"ok": True, "version": row.revision}


@router.get("/branches/{bid}/access")
def access(
    bid: str,
    page: int = Query(1, ge=1),
    page_size: int = Query(30, ge=1, le=100),
    local_only: bool = False,
    kind: str = Query("roles", pattern="^(roles|grants|candidates)$"),
    user=Depends(platform_admin),
    db=Depends(get_db),
):
    branch = db.get(m.Branch, bid)
    if not branch or branch.deleted_at is not None:
        raise HTTPException(404, "Không tìm thấy cơ sở.")
    if kind == "candidates":
        ownership = db.get(m.BranchOwnership, bid)
        home = aliased(m.Branch)
        home_owner = aliased(m.BranchOwnership)
        stmt = (
            select(m.Employee, m.User, home, home_owner)
            .select_from(m.Employee)
            .join(m.Branch, m.Branch.id == m.Employee.branch_id)
            .outerjoin(m.BranchOwnership, m.BranchOwnership.branch_id == m.Branch.id)
            .outerjoin(m.User, m.User.id == m.Employee.user_id)
            .outerjoin(home, home.id == m.User.branch_id)
            .outerjoin(home_owner, home_owner.branch_id == home.id)
            .where(
                m.Employee.branch_id == bid
                if local_only or not ownership or not branch.organization_id
                else (m.Branch.organization_id == branch.organization_id)
                & (m.BranchOwnership.user_id == ownership.user_id),
                m.Branch.active.is_(True),
                m.Employee.active.is_(True),
                (m.User.id.is_(None) | (m.User.role == "employee")),
            )
        )
        total = db.scalar(select(func.count()).select_from(stmt.subquery()))
        rows = db.execute(
            stmt.order_by(m.Employee.name, m.Employee.id)
            .offset(
                (min(page, max(1, (total + page_size - 1) // page_size)) - 1)
                * page_size
            )
            .limit(page_size)
        )
        return {
            "items": [
                {
                    "id": account.id if account else employee.id,
                    "name": employee.name,
                    "code": employee.code,
                    "branch_name": home_branch.name if home_branch else branch.name,
                    "eligibility": (
                        "no_account"
                        if not account
                        else "eligible"
                        if account.active
                        and home_branch
                        and home_branch.active
                        and home_branch.organization_id == branch.organization_id
                        and home_branch.id == employee.branch_id
                        and ownership
                        and owner_record
                        and owner_record.user_id == ownership.user_id
                        else "unavailable"
                    ),
                }
                for employee, account, home_branch, owner_record in rows
            ],
            "total": total,
            "catalog": [],
        }
    model = {
        "roles": m.BranchAccessRole,
        "grants": m.BranchAccessGrant,
    }[kind]
    stmt = select(model).where(model.branch_id == bid)
    total = db.scalar(select(func.count()).select_from(stmt.subquery()))
    rows = db.scalars(
        stmt.order_by(model.id)
        .offset(
            (min(page, max(1, (total + page_size - 1) // page_size)) - 1) * page_size
        )
        .limit(page_size)
    ).all()
    return {
        "items": [role_dict(r) if kind == "roles" else grant_dict(db, r) for r in rows],
        "total": total,
        "catalog": [
            {"code": k, "label": v[1], "group": v[0]} for k, v in PERMISSIONS.items()
        ],
    }


def access_event(db, user, row, kind, reason, snapshot):
    db.add(
        m.BranchAccessEvent(
            branch_id=row.branch_id,
            entity_kind=kind,
            entity_id=row.id,
            version=row.version,
            actor_id=user.id,
            reason=reason,
            snapshot=snapshot,
        )
    )
    audit(db, user, row.branch_id, "admin.access." + kind, row.id, reason)


@router.put("/branches/{bid}/roles/{rid}")
def write_role(
    bid: str,
    rid: str,
    data: RoleWrite,
    user=Depends(platform_admin),
    db=Depends(get_db),
):
    branch = lock_branch(db, bid)
    lock_operator(db, user)
    if not branch.active:
        raise HTTPException(409, "Cơ sở đã ngừng hoạt động.")
    permissions = expand_permissions(data.permissions)
    expands_access = False
    if rid == "new":
        svc.expected(0, data.version)
        row = m.BranchAccessRole(
            branch_id=bid, name=data.name, permissions=permissions, active=data.active
        )
        db.add(row)
        db.flush()
    else:
        row = svc.scoped(db, m.BranchAccessRole, rid, bid)
        svc.expected(row.version, data.version)
        from .authorization import DEPARTMENT_PERMISSIONS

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
                409, "Thu hồi phân công bộ phận trước khi thêm quyền toàn cơ sở."
            )
        expands_access = data.active and (
            not row.active or not set(permissions).issubset(row.permissions)
        )
        row.name, row.permissions, row.active = data.name, permissions, data.active
        row.version += 1
    access_event(db, user, row, "role", data.reason, role_dict(row))
    if expands_access:
        db.execute(
            update(m.AuthSession)
            .where(
                m.AuthSession.user_id.in_(
                    select(m.BranchAccessGrant.user_id).where(
                        m.BranchAccessGrant.role_id == row.id,
                        m.BranchAccessGrant.active.is_(True),
                    )
                )
            )
            .values(revoked=True)
        )
    return role_dict(row)


@router.put("/branches/{bid}/grants")
def write_grant(
    bid: str, data: GrantWrite, user=Depends(platform_admin), db=Depends(get_db)
):
    branch = lock_branch(db, bid)
    target = lock_operator(db, user, data.user_id)
    role = svc.scoped(db, m.BranchAccessRole, data.role_id, bid)
    grant = db.scalar(
        select(m.BranchAccessGrant).where(
            m.BranchAccessGrant.branch_id == bid,
            m.BranchAccessGrant.user_id == data.user_id,
            m.BranchAccessGrant.role_id == role.id,
            m.BranchAccessGrant.department_id.is_(None),
        )
    )
    svc.expected(grant.version if grant else 0, data.version)
    if data.active:
        home = db.get(m.Branch, target.branch_id) if target else None
        emp = db.scalar(select(m.Employee).where(m.Employee.user_id == data.user_id))
        home_owner = db.get(m.BranchOwnership, home.id) if home else None
        destination_owner = db.get(m.BranchOwnership, bid)
        if (
            not target
            or target.role != "employee"
            or not target.active
            or not emp
            or not emp.active
            or not home
            or not home.active
            or not branch.active
            or emp.branch_id != home.id
            or (not branch.organization_id and home.id != bid)
            or home.organization_id != branch.organization_id
            or not role.active
            or not home_owner
            or not destination_owner
            or home_owner.user_id != destination_owner.user_id
        ):
            raise HTTPException(
                422, "Chỉ cấp quyền cho nhân viên hoạt động trong cùng doanh nghiệp."
            )
        legacy = db.get(m.BranchManagement, (bid, target.id))
        if legacy and legacy.active:
            if not data.replace_legacy:
                raise HTTPException(
                    409,
                    "Xác nhận thay thế quyền quản lý cũ trước khi cấp quyền hạn chế.",
                )
            legacy.active = False
            legacy.version += 1
            legacy.updated_at = m.now()
            audit(db, user, bid, "admin.management.revoke", target.id, data.reason)
    elif not grant:
        raise HTTPException(404, "Không tìm thấy quyền đã cấp.")
    if not grant:
        grant = m.BranchAccessGrant(
            branch_id=bid,
            role_id=role.id,
            user_id=data.user_id,
            granted_by=user.id,
            active=data.active,
        )
        db.add(grant)
        db.flush()
    else:
        grant.active = data.active
        grant.version += 1
        grant.granted_by = user.id
        grant.updated_at = m.now()
    if data.active:
        db.execute(
            update(m.AuthSession)
            .where(m.AuthSession.user_id == data.user_id)
            .values(revoked=True)
        )
    access_event(
        db,
        user,
        grant,
        "grant",
        data.reason,
        {"active": grant.active, "user_id": grant.user_id, "role_id": role.id},
    )
    return {"ok": True}
