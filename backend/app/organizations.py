"""Platform provisioning exposes metadata, never branch business data."""

from datetime import timedelta
import secrets
from fastapi import APIRouter, Depends, HTTPException, Query, Request, Response
from pydantic import Field
from sqlalchemy import select, func
from . import models as m, services as svc
from .db import get_db
from .schemas import Schema
from .security import actor, owner, hash_token, hasher
from .api import origin_check, tokens
from .rate_limit import auth_limit
from .admin_operations import platform_admin

router = APIRouter(prefix="/api/v1")


class Provision(Schema):
    name: str = Field(min_length=2, max_length=120)
    branch_name: str = Field(min_length=2, max_length=120)
    owner_name: str = Field(min_length=2, max_length=120)
    login: str = Field(min_length=3, max_length=120, pattern=r"^[A-Za-z0-9._@+\-]+$")


class Edit(Schema):
    name: str = Field(min_length=2, max_length=120)
    version: int = Field(ge=1)


class Activate(Schema):
    token: str = Field(min_length=32, max_length=128, pattern=r"^[A-Za-z0-9_-]+$")
    password: str = Field(min_length=12, max_length=128)


def metadata(db, item):
    account = db.get(m.User, item.owner_id)
    return dict(
        id=item.id,
        name=item.name,
        active=item.active,
        version=item.version,
        owner_name=account.name,
        owner_active=account.active,
        owner_id=account.id,
        branch_count=db.scalar(
            select(func.count())
            .select_from(m.Branch)
            .where(m.Branch.organization_id == item.id)
        ),
    )


@router.get("/organizations")
def listing(
    page: int = Query(1, ge=1),
    page_size: int = Query(30, ge=10, le=100),
    search: str = Query("", max_length=120),
    user=Depends(actor),
    db=Depends(get_db),
):
    if user.role not in ("admin", "owner"):
        raise HTTPException(403, "Cần quyền chủ doanh nghiệp hoặc quản trị viên.")
    stmt = select(m.Organization)
    if user.role == "owner":
        stmt = stmt.where(m.Organization.owner_id == user.id)
    if search:
        stmt = stmt.where(
            m.Organization.name.ilike(
                "%" + search.replace("%", r"\%").replace("_", r"\_") + "%"
            )
        )
    total = db.scalar(select(func.count()).select_from(stmt.subquery()))
    return {
        "items": [
            metadata(db, o)
            for o in db.scalars(
                stmt.order_by(m.Organization.name, m.Organization.id)
                .offset((page - 1) * page_size)
                .limit(page_size)
            )
        ],
        "total": total,
        "page": page,
    }


@router.post("/organizations", status_code=201)
def provision(data: Provision, user=Depends(platform_admin), db=Depends(get_db)):
    if user.role != "admin":
        raise HTTPException(403, "Chỉ quản trị viên cấp doanh nghiệp.")
    db.refresh(user, with_for_update=True)
    if not user.active or user.role != "admin":
        raise HTTPException(403, "Quyền quản trị đã thay đổi.")
    from .security import require_live_session

    require_live_session(db, user)
    branch = m.Branch(name=data.branch_name, demo=db.get(m.Branch, user.branch_id).demo)
    db.add(branch)
    db.flush()
    account = m.User(
        branch_id=branch.id,
        role="owner",
        name=data.owner_name,
        login=data.login.lower(),
        password_hash=hasher.hash(secrets.token_urlsafe(48)),
        active=False,
    )
    db.add(account)
    db.flush()
    org = m.Organization(owner_id=account.id, name=data.name)
    db.add(org)
    db.flush()
    branch.organization_id = org.id
    db.add(m.BranchOwnership(branch_id=branch.id, user_id=account.id))
    raw = secrets.token_urlsafe(32)
    activation = m.OwnerActivation(
        user_id=account.id,
        branch_id=branch.id,
        issued_by=user.id,
        token_hash=hash_token(raw),
        expires_at=m.now() + timedelta(hours=48),
    )
    db.add(activation)
    db.add(
        m.Audit(
            branch_id=branch.id,
            actor_id=user.id,
            action="organization.provision",
            resource_id=org.id,
        )
    )
    db.flush()
    return {**metadata(db, org), "activation": raw, "expires_at": activation.expires_at}


@router.put("/organizations/{oid}")
def edit(oid: str, data: Edit, user=Depends(owner), db=Depends(get_db)):
    svc.lock_branch(db, user)
    org = db.scalar(
        select(m.Organization).where(m.Organization.id == oid).with_for_update()
    )
    if not org or org.owner_id != user.id or not org.active:
        raise HTTPException(404, "Không tìm thấy doanh nghiệp.")
    svc.expected(org.version, data.version)
    org.name = data.name
    org.version += 1
    svc.audit(db, user, "organization.update", org.id)
    return metadata(db, org)


@router.post("/auth/activate-owner", status_code=201)
def activate(data: Activate, request: Request, response: Response, db=Depends(get_db)):
    origin_check(request)
    auth_limit(request, "owner-activate", data.token)
    invite = db.scalar(
        select(m.OwnerActivation).where(
            m.OwnerActivation.token_hash == hash_token(data.token)
        )
    )
    invalid = "Mã kích hoạt không hợp lệ, hết hạn hoặc đã dùng."
    if not invite:
        raise HTTPException(422, invalid)
    branch = db.scalar(
        select(m.Branch).where(m.Branch.id == invite.branch_id).with_for_update()
    )
    db.refresh(invite)
    account = db.get(m.User, invite.user_id)
    issuer = db.scalar(
        select(m.User)
        .where(m.User.id == invite.issued_by)
        .with_for_update()
        .execution_options(populate_existing=True)
    )
    org = (
        db.get(m.Organization, branch.organization_id)
        if branch.organization_id
        else None
    )
    if (
        invite.consumed_at
        or invite.expires_at <= m.now()
        or not branch.active
        or not org
        or not org.active
        or org.owner_id != account.id
        or account.role != "owner"
        or account.active
        or not issuer.active
        or issuer.role != "admin"
    ):
        raise HTTPException(422, invalid)
    account.password_hash = hasher.hash(data.password)
    account.active = True
    invite.consumed_at = m.now()
    db.add(
        m.Audit(
            branch_id=branch.id,
            actor_id=account.id,
            action="organization.activate",
            resource_id=org.id,
        )
    )
    return tokens(db, account, response, request=request)
