"""Owner grants branch operations; delegates cannot grant or change ownership."""

from fastapi import APIRouter, Depends, HTTPException, Query
from pydantic import Field
from sqlalchemy import select, func, or_
from . import models as m, services as svc
from .branches import visible
from .db import get_db
from .schemas import Schema
from .security import owner, require_live_session

router = APIRouter(prefix="/api/v1")


class GrantUpdate(Schema):
    active: bool
    version: int = Field(ge=0)


@router.get("/branches/{bid}/managements")
def managements(
    bid: str,
    page: int = Query(1, ge=1),
    search: str = Query("", max_length=120),
    user=Depends(owner),
    db=Depends(get_db),
):
    visible(db, user, bid)
    stmt = (
        select(m.User, m.Employee, m.Branch)
        .join(m.Employee, m.Employee.user_id == m.User.id)
        .join(m.Branch, m.Branch.id == m.Employee.branch_id)
        .join(m.BranchOwnership, m.BranchOwnership.branch_id == m.Branch.id)
        .where(
            m.BranchOwnership.user_id == user.id,
            m.User.role == "employee",
            m.User.active.is_(True),
            m.Employee.active.is_(True),
        )
    )
    if search:
        term = "%" + search.replace("%", r"\%").replace("_", r"\_") + "%"
        stmt = stmt.where(
            or_(
                m.Employee.name.ilike(term),
                m.Employee.code.ilike(term),
                m.Branch.name.ilike(term),
            )
        )
    total = db.scalar(select(func.count()).select_from(stmt.subquery()))
    candidates = db.execute(
        stmt.order_by(m.Employee.name, m.Employee.id).offset((page - 1) * 30).limit(30)
    ).all()
    grants = db.execute(
        select(m.BranchManagement, m.User)
        .join(m.User, m.User.id == m.BranchManagement.user_id)
        .where(m.BranchManagement.branch_id == bid)
        .order_by(m.User.name)
    ).all()
    return {
        "access_grant_count": db.scalar(
            select(func.count())
            .select_from(m.BranchAccessGrant)
            .where(
                m.BranchAccessGrant.branch_id == bid,
                m.BranchAccessGrant.active.is_(True),
            )
        ),
        "total": total,
        "page": page,
        "candidates": [
            {
                "user_id": account.id,
                "name": emp.name,
                "code": emp.code,
                "home_branch": branch.name,
            }
            for account, emp, branch in candidates
        ],
        "grants": [
            {
                "user_id": account.id,
                "name": account.name,
                "active": grant.active,
                "version": grant.version,
                "updated_at": grant.updated_at,
            }
            for grant, account in grants
        ],
    }


@router.put("/branches/{bid}/managements/{uid}")
def update(
    bid: str, uid: str, data: GrantUpdate, user=Depends(owner), db=Depends(get_db)
):
    visible(db, user, bid)
    branch = db.scalar(select(m.Branch).where(m.Branch.id == bid).with_for_update())
    db.refresh(user, with_for_update=True)
    if not user.active or user.role != "owner":
        raise HTTPException(403, "Quyền chủ cơ sở đã thay đổi.")
    require_live_session(db, user)
    visible(db, user, bid)
    grant = db.get(m.BranchManagement, (bid, uid))
    svc.expected(grant.version if grant else 0, data.version)
    if data.active:
        account = db.scalar(select(m.User).where(m.User.id == uid).with_for_update())
        emp = db.scalar(
            select(m.Employee).where(m.Employee.user_id == uid).with_for_update()
        )
        home_owner = db.get(m.BranchOwnership, emp.branch_id) if emp else None
        if (
            not branch.active
            or not account
            or not account.active
            or account.role != "employee"
            or not emp
            or not emp.active
            or not home_owner
            or home_owner.user_id != user.id
        ):
            raise HTTPException(
                422,
                "Chỉ giao quyền cho nhân viên đang hoạt động thuộc các cơ sở của bạn.",
            )
    elif not grant:
        raise HTTPException(404, "Không tìm thấy quyền quản lý.")
    if not grant:
        grant = m.BranchManagement(
            branch_id=bid, user_id=uid, granted_by=user.id, active=True, version=1
        )
        db.add(grant)
    else:
        grant.active = data.active
        grant.version += 1
        grant.granted_by = user.id
    grant.updated_at = m.now()
    db.add(
        m.Audit(
            branch_id=bid,
            actor_id=user.id,
            action="management.grant" if data.active else "management.revoke",
            resource_id=uid,
        )
    )
    return {"ok": True, "version": grant.version}
