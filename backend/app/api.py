from .config import ORIGIN
from . import workplaces as wp
from datetime import date, timedelta
from zoneinfo import ZoneInfo
from hashlib import sha256
import json
import secrets
from typing import Literal
from pydantic import Field
from fastapi import APIRouter, Depends, HTTPException, Request, Response, Header, Query
from fastapi.encoders import jsonable_encoder
from sqlalchemy import select, delete, func, case
from .db import get_db
from . import models as m, schemas as s, services as svc
from .security import (
    actor,
    manager,
    owner,
    is_manager,
    own_employee,
    verify_password,
    hash_password,
    dummy_hash,
    hash_token,
    access_token,
)
from .config import ENV, AUTH_ORIGINS, mfa_login_required
from .rate_limit import limiter, auth_limit
from .cache import reference_cache
from .domain import AVAILABILITY_REASON, TZ, covered, minutes

router = APIRouter(prefix="/api/v1")
SESSION_LIFETIME = timedelta(days=7)
EMPLOYEE_INVITATION_LIFETIME = timedelta(minutes=10)
attempts = limiter  # Compatibility for dev/test reset; never flush shared Redis.


def origin_check(request):
    if request.headers.get("origin") not in AUTH_ORIGINS:
        raise HTTPException(403, "Nguồn truy cập không được phép.")


def set_refresh(response, token):
    response.set_cookie(
        "khub_refresh",
        token,
        httponly=True,
        secure=ENV == "production",
        samesite="strict",
        max_age=int(SESSION_LIFETIME.total_seconds()),
        path="/api/v1/auth",
    )


def tokens(db, user, response, session=None, mfa_verified=False, request=None):
    issued_at = m.now()
    # The stored hash covers both the timestamp and the random credential.
    refresh = f"{int(issued_at.timestamp())}.{secrets.token_urlsafe(48)}"
    if not session:
        session = m.AuthSession(
            user_id=user.id,
            user_agent=request.headers.get("user-agent", "")[:500] if request else None,
            created_at=issued_at,
            refresh_hash=hash_token(refresh),
            expires_at=issued_at + SESSION_LIFETIME,
            mfa_verified=mfa_verified,
        )
        db.add(session)
        db.flush()
    else:
        session.refresh_hash = hash_token(refresh)
    set_refresh(response, refresh)
    return {
        "access_token": access_token(user, session, issued_at=issued_at),
        "token_type": "bearer",
    }


def idem(db, user, key, path, body, callback):
    if not key or len(key) > 100:
        raise HTTPException(422, "Idempotency-Key bắt buộc, tối đa 100 ký tự.")
    digest = sha256(json.dumps(body, sort_keys=True, default=str).encode()).hexdigest()
    old = db.get(m.Idempotency, (user.id, key))
    if old:
        if old.path != path or old.body_hash != digest:
            raise HTTPException(
                409, "Idempotency-Key đã được sử dụng cho dữ liệu khác."
            )
        return old.response
    result = jsonable_encoder(callback())
    db.add(
        m.Idempotency(
            user_id=user.id, key=key, path=path, body_hash=digest, response=result
        )
    )
    db.flush()
    return result


@router.post("/auth/login")
def login(data: s.Login, request: Request, response: Response, db=Depends(get_db)):
    if request.headers.get("origin") and request.headers["origin"] not in AUTH_ORIGINS:
        raise HTTPException(403, "Nguồn truy cập không được phép.")
    auth_limit(request, "login-account", data.login.lower())
    user = db.scalar(
        select(m.User).where(m.User.login == data.login.lower()).with_for_update()
    )
    ok = verify_password(user.password_hash if user else dummy_hash, data.password)
    if not user or user.account_id or not ok or not user.active:
        raise HTTPException(401, "Tài khoản hoặc mật khẩu không đúng.")
    verified = False
    if user.mfa_secret and mfa_login_required(user.role):
        from .mfa import consume

        if not data.otp:
            raise HTTPException(
                401,
                {
                    "code": "MFA_REQUIRED",
                    "message": "Nhập mã xác thực hai bước để tiếp tục.",
                },
            )
        if not consume(user, data.otp):
            raise HTTPException(
                401,
                {
                    "code": "MFA_INVALID",
                    "message": "Mã xác thực không đúng, đã dùng hoặc hết hạn.",
                },
            )
        verified = True
    return tokens(db, user, response, mfa_verified=verified, request=request)


@router.post("/auth/refresh")
def refresh(request: Request, response: Response, db=Depends(get_db)):
    origin_check(request)
    cookie = request.cookies.get("khub_refresh", "")
    auth_limit(request, "refresh-token", cookie)
    session = db.scalar(
        select(m.AuthSession)
        .where(m.AuthSession.refresh_hash == hash_token(cookie))
        .with_for_update()
    )
    if not session or session.revoked or session.expires_at <= m.now():
        raise HTTPException(401, "Phiên đăng nhập đã hết hạn.")
    user = db.get(m.User, session.user_id)
    if not user.active or user.account_id:
        raise HTTPException(401, "Tài khoản đã bị khóa.")
    # Concurrent tab restores can reuse the same short-lived access token.
    # Only the current cookie matches the locked row. Legacy cookies rotate once.
    if request.headers.get("X-KHub-Resume") == "1":
        stamp, sep, _ = cookie.partition(".")
        if sep and stamp.isascii() and stamp.isdecimal():
            now = m.now()
            age = int(now.timestamp()) - int(stamp)
            if 0 <= age < 120:
                return {
                    "access_token": access_token(
                        user, session, issued_at=now - timedelta(seconds=age)
                    ),
                    "token_type": "bearer",
                }
    return tokens(db, user, response, session)


def invitation_email(emp):
    return ((emp.profile_data or {}).get("email") or "").strip().lower()


def check_invitation_login(db, login, branch_id):
    existing = db.scalar(select(m.User).where(func.lower(m.User.login) == login))
    if not existing:
        return
    wp.check_new_branch(db, existing, branch_id)


@router.post("/employees/{eid}/account-invitation", status_code=201)
def account_invitation(eid: str, user=Depends(manager), db=Depends(get_db)):
    svc.lock_branch(db, user)
    emp = svc.scoped(db, m.Employee, eid, user.branch_id)
    if not emp.active or emp.user_id:
        raise HTTPException(
            409, "Chỉ mời nhân viên đang hoạt động và chưa có tài khoản."
        )
    recipient = invitation_email(emp)
    if recipient:
        check_invitation_login(db, recipient, emp.branch_id)
    for old in db.scalars(
        select(m.AccountInvitation).where(
            m.AccountInvitation.employee_id == emp.id,
            m.AccountInvitation.consumed_at.is_(None),
        )
    ):
        old.revoked = True
    raw = secrets.token_urlsafe(32)
    invite = m.AccountInvitation(
        recipient=recipient or None,
        branch_id=user.branch_id,
        employee_id=emp.id,
        issued_by=user.id,
        token_hash=hash_token(raw),
        expires_at=m.now() + EMPLOYEE_INVITATION_LIFETIME,
    )
    db.add(invite)
    db.flush()
    svc.audit(db, user, "auth.invitation.create", emp.id)
    from .employee_mail import enqueue

    delivery = enqueue(db, emp, invite, raw)
    return {
        "employee_id": emp.id,
        "registration_url": ORIGIN.rstrip("/") + "/register-employee",
        "invitation": raw,
        "expires_at": invite.expires_at,
        "email_delivery": delivery,
    }


@router.delete("/employees/{eid}/account-invitation")
def revoke_account_invitation(eid: str, user=Depends(manager), db=Depends(get_db)):
    svc.lock_branch(db, user)
    emp = svc.scoped(db, m.Employee, eid, user.branch_id)
    revoked = 0
    for invite in db.scalars(
        select(m.AccountInvitation).where(
            m.AccountInvitation.employee_id == emp.id,
            m.AccountInvitation.consumed_at.is_(None),
            m.AccountInvitation.revoked.is_(False),
        )
    ):
        invite.revoked = True
        revoked += 1
    svc.audit(db, user, "auth.invitation.revoke", emp.id)
    return {"ok": True, "revoked": revoked}


@router.post("/auth/register-owner", status_code=201)
def owner_register(
    data: s.OwnerRegister, request: Request, response: Response, db=Depends(get_db)
):
    from .owner_email_verification import start

    return start(data, request, db)


def provision_owner(db, login, password_hash, owner_name=None, company_name=None):
    # The transaction owns every new record; no caller-supplied role or branch.
    branch = m.Branch(name="Chi nhánh mới", onboarding_pending=True, demo=False)
    db.add(branch)
    db.flush()
    user = m.User(
        branch_id=branch.id,
        login=login,
        password_hash=password_hash,
        role="owner",
        name=owner_name or login,
    )
    db.add(user)
    db.flush()
    organization = m.Organization(
        owner_id=user.id, name=company_name or "Doanh nghiệp mới"
    )
    db.add(organization)
    db.flush()
    branch.organization_id = organization.id
    db.add(m.BranchOwnership(branch_id=branch.id, user_id=user.id))
    svc.audit(db, user, "auth.owner.register", organization.id)
    return user


@router.post("/auth/register", status_code=201)
def account_register(
    data: s.AccountRegister, request: Request, response: Response, db=Depends(get_db)
):
    origin_check(request)
    auth_limit(request, "register-token", data.invitation)
    login = data.login.lower()
    invite, emp = valid_invitation(db, data.invitation, login)
    if db.scalar(select(m.User.id).where(func.lower(m.User.login) == login)):
        raise HTTPException(409, "Email đã có tài khoản. Đăng nhập, chọn Đổi công ty rồi nhập mã mời.")
    user = m.User(
        branch_id=invite.branch_id, login=login, password_hash=hash_password(data.password),
        role="employee", name=emp.name,
    )
    db.add(user)
    db.flush()
    bind_invitation(db, user, invite, emp)
    return tokens(db, user, response, request=request)


def valid_invitation(db, raw, login):
    from .authorization import permits_employee

    digest = hash_token(raw)
    invite = db.scalar(
        select(m.AccountInvitation).where(m.AccountInvitation.token_hash == digest)
    )
    invalid = (
        "Mã mời không hợp lệ, đã dùng hoặc hết hạn. Liên hệ quản lý để nhận mã mới."
    )
    if not invite:
        raise HTTPException(422, invalid)
    # Match Google and owner registration: serialize by email before branch locks.
    from .owner_email_verification import lock_email

    lock_email(db, login)
    db.scalar(select(m.Branch).where(m.Branch.id == invite.branch_id).with_for_update())
    db.refresh(invite, with_for_update=True)
    emp = db.get(m.Employee, invite.employee_id)
    issuer = db.get(m.User, invite.issued_by)
    db.refresh(emp, with_for_update=True)
    if (
        invite.revoked
        or invite.consumed_at
        or invite.expires_at <= m.now()
        or not emp.active
        or emp.user_id
        or emp.branch_id != invite.branch_id
        or not issuer.active
        or not permits_employee(db, issuer, invite.branch_id, "employees.invite", emp)
        or not db.get(m.Branch, invite.branch_id).active
    ):
        raise HTTPException(422, invalid)
    current = invitation_email(emp)
    if invite.recipient and current != invite.recipient:
        raise HTTPException(422, "Email hồ sơ đã thay đổi. Hãy yêu cầu quản lý cấp lại mã mời.")
    if current and login != current:
        raise HTTPException(422, "Email không khớp với lời mời. Hãy nhập đúng email đã nhận mã.")
    return invite, emp


def bind_invitation(db, user, invite, emp):
    emp.user_id = user.id
    emp.version += 1
    invite.consumed_at = m.now()
    if not user.account_id:
        svc.audit(db, user, "auth.register", emp.id)


@router.get("/workplaces")
def list_workplaces(user=Depends(actor), db=Depends(get_db)):
    account = user._identity
    result = []
    for bid, profile in wp.workplaces(db, account).items():
        branch = db.get(m.Branch, bid)
        if branch.deleted_at is not None:
            continue
        org = db.get(m.Organization, branch.organization_id) if branch.organization_id else None
        result.append(dict(id=bid, name=branch.name, role=profile.role, active=branch.active,
                           company=org.name if org else None))
    return result


class JoinWorkplace(s.Schema):
    invitation: str = Field(min_length=32, max_length=128, pattern=r"^[A-Za-z0-9_-]+$")


@router.post("/workplaces/join", status_code=201)
def join_workplace(data: JoinWorkplace, request: Request, user=Depends(actor), db=Depends(get_db)):
    origin_check(request)
    auth_limit(request, "register-token", data.invitation)
    invite, emp = valid_invitation(db, data.invitation, user._identity.login.lower())
    account = wp.lock_identity(db, user)
    wp.check_new_branch(db, account, invite.branch_id)
    profile = wp.add_profile(db, account, invite.branch_id, "employee", emp.name)
    bind_invitation(db, profile, invite, emp)
    db.flush()
    # Joining can connect two profiles with schedules that were already published.
    branch = db.get(m.Branch, invite.branch_id)
    svc.preserve_published(db, branch)
    branch.revision += 1
    svc.audit(db, profile, "workplace.join", emp.id)
    return {"id": invite.branch_id, "role": profile.role}


class CreateWorkplace(s.Schema):
    company_name: s.Name
    owner_name: s.Name


@router.post("/workplaces/company", status_code=201)
def create_company(data: CreateWorkplace, request: Request, user=Depends(actor), db=Depends(get_db)):
    origin_check(request)
    account = wp.lock_identity(db, user)
    # The identity lock serializes retries, including requests from different profiles.
    names = db.scalars(
        select(m.Organization.name)
        .join(m.User, m.Organization.owner_id == m.User.id)
        .where((m.User.id == account.id) | (m.User.account_id == account.id))
    )
    if any(name.casefold() == data.company_name.casefold() for name in names):
        raise HTTPException(409, "Bạn đã có công ty tên này. Hãy chọn tên khác hoặc thêm chi nhánh vào công ty hiện có.")
    branch = m.Branch(name=data.company_name, onboarding_pending=True, demo=False)
    db.add(branch)
    db.flush()
    profile = wp.add_profile(db, account, branch.id, "owner", data.owner_name)
    company = m.Organization(owner_id=profile.id, name=data.company_name)
    db.add(company)
    db.flush()
    branch.organization_id = company.id
    db.add(m.BranchOwnership(branch_id=branch.id, user_id=profile.id))
    svc.audit(db, profile, "workplace.company.create", company.id)
    return {"id": branch.id, "role": profile.role}


@router.post("/auth/logout")
def logout(request: Request, response: Response, db=Depends(get_db)):
    origin_check(request)
    session = db.scalar(
        select(m.AuthSession)
        .where(
            m.AuthSession.refresh_hash
            == hash_token(request.cookies.get("khub_refresh", ""))
        )
        .with_for_update()
    )
    if session:
        session.revoked = True
    response.delete_cookie("khub_refresh", path="/api/v1/auth")
    return {"ok": True}


@router.get("/auth/sessions")
def account_sessions(user=Depends(actor), db=Depends(get_db)):
    return [
        {
            "id": r.id,
            "user_agent": r.user_agent,
            "created_at": r.created_at,
            "expires_at": r.expires_at,
            "current": r.id == user._session_id,
        }
        for r in db.scalars(
            select(m.AuthSession)
            .where(
                m.AuthSession.user_id == user.id,
                m.AuthSession.revoked.is_(False),
                m.AuthSession.expires_at > m.now(),
            )
            .order_by(m.AuthSession.created_at.desc().nullslast(), m.AuthSession.id)
        )
    ]


def lock_account_sessions(db, user):
    db.execute(select(m.User).where(m.User.id == user.id).with_for_update())
    live = db.scalar(
        select(m.AuthSession)
        .where(m.AuthSession.id == user._session_id)
        .with_for_update()
        .execution_options(populate_existing=True)
    )
    if not live or live.revoked or live.expires_at <= m.now():
        raise HTTPException(401, "Phiên đăng nhập đã hết hạn hoặc bị thu hồi.")


@router.post("/auth/sessions/revoke-all")
def revoke_all_sessions(response: Response, user=Depends(actor), db=Depends(get_db)):
    lock_account_sessions(db, user)
    for row in db.scalars(
        select(m.AuthSession)
        .where(m.AuthSession.user_id == user.id)
        .order_by(m.AuthSession.id)
        .with_for_update()
    ):
        row.revoked = True
    response.delete_cookie("khub_refresh", path="/api/v1/auth")
    svc.audit(db, user, "auth.sessions.revoke_all", user.id)
    return {"ok": True}


@router.post("/auth/sessions/{sid}/revoke")
def revoke_session(
    sid: str, response: Response, user=Depends(actor), db=Depends(get_db)
):
    lock_account_sessions(db, user)
    row = db.scalar(
        select(m.AuthSession)
        .where(m.AuthSession.id == sid, m.AuthSession.user_id == user.id)
        .with_for_update()
    )
    if not row:
        raise HTTPException(404, "Không tìm thấy phiên đăng nhập.")
    row.revoked = True
    if sid == user._session_id:
        response.delete_cookie("khub_refresh", path="/api/v1/auth")
    svc.audit(db, user, "auth.sessions.revoke", sid)
    return {"ok": True}


@router.put("/auth/password")
def password(data: s.Password, user=Depends(actor), db=Depends(get_db)):
    svc.lock_branch(db, user)
    if not verify_password(user.password_hash, data.current_password):
        raise HTTPException(422, "Mật khẩu hiện tại không đúng.")
    user.password_hash = hash_password(data.new_password)
    for session in db.scalars(
        select(m.AuthSession).where(m.AuthSession.user_id == user.id)
    ).all():
        session.revoked = True
    svc.audit(db, user, "auth.password", user.id)
    return {"ok": True}


@router.get("/me")
def me(user=Depends(actor), db=Depends(get_db)):
    from .authorization import role_labels

    preferences = dict(
        db.execute(
            select(m.OwnerHrmSettings.section, m.OwnerHrmSettings.values).where(
                m.OwnerHrmSettings.branch_id == user.branch_id,
                m.OwnerHrmSettings.section.in_(["scheduling", "employees"]),
            )
        ).all()
    )
    emp = db.scalar(
        select(m.Employee).where(
            m.Employee.user_id == user.id, m.Employee.branch_id == user.branch_id
        )
    )
    branch = db.get(m.Branch, user.branch_id)
    return {
        "id": user.id,
        "name": user.name,
        "login": getattr(user, "_identity", user).login,
        "role": user.role,
        "can_manage_branch": is_manager(user),
        "access_roles": role_labels(db, branch, [user.id]).get(user.id, [])
        if user.role == "employee" and is_manager(user)
        else [],
        "has_work_profiles": wp.linked(db, user),
        "permissions": sorted(getattr(user, "_access_permissions", {})),
        "permission_scopes": {
            key: None if value is None else sorted(value)
            for key, value in getattr(user, "_access_permissions", {}).items()
        },
        "legacy_management": bool(getattr(user, "_legacy_management", False)),
        "mfa_enabled": bool(getattr(user, "_identity", user).mfa_secret),
        "mfa_required": mfa_login_required(user.role),
        "mfa_verified": bool(getattr(user, "_mfa_verified", False)),
        "employee_id": emp.id if emp else None,
        "branch": {
            "id": branch.id,
            "name": branch.name,
            "revision": branch.revision,
            "onboarding_pending": branch.onboarding_pending,
            "demo": branch.demo,
            "show_positions": preferences.get("scheduling", {}).get(
                "show_positions", True
            ),
            "require_identity": preferences.get("employees", {}).get(
                "require_identity", False
            ),
            "rest_minutes": branch.rest_minutes,
            "daily_minutes": branch.daily_minutes,
        },
    }


@router.get("/skills")
def skills(user=Depends(actor), db=Depends(get_db)):
    branch = db.get(m.Branch, user.branch_id)

    def load():
        return [
            {"id": x.id, "name": x.name}
            for x in db.scalars(
                select(m.Skill)
                .where(m.Skill.branch_id == user.branch_id)
                .order_by(m.Skill.name)
            )
        ]

    return reference_cache(user.branch_id, branch.revision, "skills", load)


@router.post("/skills", status_code=201)
def skill_create(data: s.SkillCreate, user=Depends(manager), db=Depends(get_db)):
    branch = svc.lock_branch(db, user)
    item = m.Skill(branch_id=user.branch_id, name=data.name)
    db.add(item)
    db.flush()
    branch.revision += 1
    svc.audit(db, user, "skill.create", item.id)
    return {"id": item.id, "name": item.name, "revision": branch.revision}


@router.get("/employees")
def employees(
    q: str = Query("", max_length=120),
    page: int = 1,
    page_size: int = 50,
    active: bool | None = None,
    has_account: bool | None = None,
    skill_id: str | None = None,
    catalog_id: str | None = None,
    department_id: str | None = None,
    employment_status: str | None = None,
    position_id: str | None = None,
    level_id: str | None = None,
    work_form: Literal["FULLTIME", "PARTTIME"] | None = None,
    birth_date: date | None = None,
    directory: bool = False,
    purpose: Literal["tasks.write", "tasks.automation", "employees.invite"]
    | None = None,
    user=Depends(manager),
    db=Depends(get_db),
):
    page, page_size = max(1, page), min(100, max(1, page_size))
    stmt = select(m.Employee).where(m.Employee.branch_id == user.branch_id)
    from .authorization import employee_condition

    stmt = stmt.where(employee_condition(db, m.Employee.id))
    if department_id:
        stmt = stmt.where(m.Employee.department_id == department_id)
    for kind, entry_id in (("position", position_id), ("level", level_id)):
        if entry_id:
            entry = svc.scoped(db, m.CatalogEntry, entry_id, user.branch_id)
            if entry.kind != kind:
                raise HTTPException(422, "Danh mục không đúng loại bộ lọc.")
            stmt = stmt.where(getattr(m.Employee, kind + "_id") == entry_id)
    if work_form:
        stmt = stmt.where(m.Employee.profile_data["work_form"].astext == work_form)
    if birth_date:
        stmt = stmt.where(
            m.Employee.profile_data["birth_date"].astext == birth_date.isoformat()
        )
    if employment_status:
        if employment_status not in {
            "permanent",
            "probation",
            "part_time",
            "unspecified",
        }:
            raise HTTPException(422, "Trạng thái nhân viên không hợp lệ.")
        stmt = stmt.where(m.Employee.employment_status == employment_status)
    if purpose:
        if user.role != "owner" and purpose not in getattr(
            user, "_access_permissions", {}
        ):
            raise HTTPException(403, "Bạn chưa được cấp hành động chọn người nhận này.")
        stmt = stmt.where(
            employee_condition(db, m.Employee.id, purpose, include_own=False)
        )
    if active is not None:
        stmt = stmt.where(m.Employee.active == active)
    if directory and has_account is None:
        has_account = True
    if has_account is not None:
        stmt = stmt.where(
            m.Employee.user_id.is_not(None)
            if has_account
            else m.Employee.user_id.is_(None)
        )
    if skill_id:
        svc.scoped(db, m.Skill, skill_id, user.branch_id)
        stmt = stmt.where(
            m.Employee.id.in_(
                select(m.EmployeeSkill.employee_id).where(
                    m.EmployeeSkill.skill_id == skill_id
                )
            )
        )
    if catalog_id:
        entry = svc.scoped(db, m.CatalogEntry, catalog_id, user.branch_id)
        stmt = stmt.where(getattr(m.Employee, entry.kind + "_id") == catalog_id)
    if q:
        stmt = stmt.where(
            m.Employee.name.icontains(q[:120], autoescape=True)
            | m.Employee.code.icontains(q[:120], autoescape=True)
        )
    owner_row = None
    if directory and user.role == "owner" and has_account is not False and not purpose:
        linked = db.scalar(
            select(m.Employee.id).where(
                m.Employee.user_id == user.id, m.Employee.branch_id == user.branch_id
            )
        )
        if not linked:
            profile = db.get(m.AccountProfile, user.id)
            personal = profile.data if profile else {}
            matches = (
                (active is None or active == user.active)
                and not any(
                    (
                        department_id,
                        employment_status,
                        position_id,
                        level_id,
                        work_form,
                        birth_date,
                        skill_id,
                        catalog_id,
                    )
                )
                and (not q or q.casefold() in user.name.casefold())
            )
            if matches:
                owner_row = {
                    "id": user.id,
                    "directory_account": True,
                    "code": "—",
                    "name": user.name,
                    "email": personal.get("email")
                    or (user.login if "@" in user.login else ""),
                    "phone": personal.get("phone", ""),
                    "branch_id": user.branch_id,
                    "branch_name": db.get(m.Branch, user.branch_id).name,
                    "department_name": "",
                    "department_id": None,
                    "position": "Chủ thương hiệu",
                    "active": user.active,
                    "has_account": True,
                    "account_id": user.id,
                    "account_role": "owner",
                    "skills": [],
                    "version": profile.version if profile else 0,
                    "employment_status": "unspecified",
                }
    total = db.scalar(select(func.count()).select_from(stmt.subquery())) + bool(
        owner_row
    )
    owner_ids = select(m.User.id).where(m.User.role == "owner")
    offset = max(0, (page - 1) * page_size - bool(owner_row))
    rows = db.scalars(
        stmt.order_by(
            case((m.Employee.user_id.in_(owner_ids), 0), else_=1),
            m.Employee.active.desc(),
            m.Employee.name,
            m.Employee.id,
        )
        .offset(offset)
        .limit(page_size - (1 if owner_row and page == 1 else 0))
    ).all()
    items = [svc.employee_dict(db, e) for e in rows]
    if directory and user.role == "owner":
        from .authorization import role_labels

        labels = role_labels(
            db,
            db.get(m.Branch, user.branch_id),
            [e.user_id for e in rows if e.active and e.user_id],
        )
        for item, employee in zip(items, rows, strict=True):
            item["access_roles"] = labels.get(employee.user_id, [])
    return {
        "items": ([owner_row] if owner_row and page == 1 else []) + items,
        "total": total,
        "page": page,
    }


def employee_write(db, data, user, emp=None):
    if emp and emp.user_id:
        account = db.get(m.User, emp.user_id)
        if account.role != "employee":
            raise HTTPException(
                403, "Không thay đổi tài khoản đặc quyền qua hồ sơ nhân viên."
            )
    if any(
        not db.scalar(
            select(m.Skill).where(
                m.Skill.id == x.skill_id, m.Skill.branch_id == user.branch_id
            )
        )
        for x in data.skills
    ):
        raise HTTPException(422, "Kỹ năng không thuộc cơ sở.")
    if not emp or (
        isinstance(data, s.EmployeeUpdate) and data.active and not emp.active
    ):
        from .subscription_payments import check_employee_capacity

        check_employee_capacity(db, db.get(m.Branch, user.branch_id), user)
    if not emp:
        account = None
        if data.login:
            account = m.User(
                branch_id=user.branch_id,
                login=data.login.lower(),
                password_hash=hash_password(data.password),
                role="employee",
                name=data.name,
            )
            db.add(account)
            db.flush()
        emp = m.Employee(
            branch_id=user.branch_id, user_id=account.id if account else None
        )
        db.add(emp)
    elif data.login or data.password:
        raise HTTPException(
            422, "Không thay đổi thông tin đăng nhập qua hồ sơ nhân viên."
        )
    if emp.position != data.position:
        emp.position_id = None
    emp.code, emp.name, emp.position = data.code, data.name, data.position
    emp.weekly_minutes, emp.target_minutes = data.weekly_minutes, data.target_minutes
    if isinstance(data, s.EmployeeUpdate):
        emp.active = data.active
        emp.version += 1
        if emp.user_id:
            account = wp.set_employment_active(db, emp)
            account.name = emp.name
    db.flush()
    db.execute(delete(m.EmployeeSkill).where(m.EmployeeSkill.employee_id == emp.id))
    for level in data.skills:
        db.add(
            m.EmployeeSkill(
                employee_id=emp.id, skill_id=level.skill_id, level=level.level
            )
        )
    return emp


@router.post("/employees", status_code=201)
def employee_create(data: s.EmployeeCreate, user=Depends(manager), db=Depends(get_db)):
    branch = svc.lock_branch(db, user)
    emp = employee_write(db, data, user)
    branch.revision += 1
    svc.audit(db, user, "employee.create", emp.id)
    db.flush()
    return svc.employee_dict(db, emp)


@router.patch("/employees/{eid}")
def employee_update(
    eid: str, data: s.EmployeeUpdate, user=Depends(manager), db=Depends(get_db)
):
    branch = svc.lock_branch(db, user)
    emp = svc.scoped(db, m.Employee, eid, user.branch_id)
    svc.expected(emp.version, data.version)
    from .profiles import snapshot as profile_snapshot, record as record_profile

    before = profile_snapshot(emp)
    employee_write(db, data, user, emp)
    record_profile(db, user, emp, before, "Cập nhật hồ sơ nhân viên")
    svc.preserve_published(db, branch)
    branch.revision += 1
    svc.audit(db, user, "employee.update", emp.id)
    svc.notify(
        db,
        emp.id,
        f"[{branch.name[:60]}] {user.name[:80]} vừa cập nhật thông tin hồ sơ của bạn.",
    )
    return svc.employee_dict(db, emp)


@router.delete("/employees/{eid}")
def employee_archive(
    eid: str,
    version: int,
    data: s.EmployeeTermination | None = None,
    user=Depends(manager),
    db=Depends(get_db),
):
    branch = svc.lock_branch(db, user)
    emp = svc.scoped(db, m.Employee, eid, user.branch_id)
    if emp.user_id and db.get(m.User, emp.user_id).role != "employee":
        raise HTTPException(403, "Không khóa tài khoản đặc quyền qua hồ sơ nhân viên.")
    svc.expected(emp.version, version)
    from .profiles import snapshot as profile_snapshot, record as record_profile

    before = profile_snapshot(emp)
    if data:
        today = m.now().astimezone(ZoneInfo("Asia/Ho_Chi_Minh")).date()
        if data.leave_date != today:
            raise HTTPException(422, "Hiện chỉ hỗ trợ nghỉ việc ngay trong ngày.")
        emp.profile_data = {
            **(emp.profile_data or {}),
            "termination_date": data.leave_date.isoformat(),
            "termination_note": data.note,
        }
    emp.active = False
    emp.version += 1
    record_profile(db, user, emp, before, "Ngừng hoạt động hồ sơ")
    if emp.user_id:
        wp.set_employment_active(db, emp)
    svc.preserve_published(db, branch)
    branch.revision += 1
    svc.audit(db, user, "employee.archive", emp.id)
    return {"ok": True}


@router.get("/periods")
def periods(user=Depends(actor), db=Depends(get_db)):
    rows = db.scalars(
        select(m.Period)
        .where(m.Period.branch_id == user.branch_id)
        .order_by(m.Period.start_at.desc())
        .limit(100)
    ).all()
    return [
        {
            "id": p.id,
            "start_at": p.start_at,
            "end_at": p.end_at,
            "deadline": p.deadline,
            "registration_open": p.registration_open and p.deadline > m.now(),
        }
        for p in rows
    ]


@router.post("/periods", status_code=201)
def period_create(data: s.PeriodCreate, user=Depends(manager), db=Depends(get_db)):
    from .domain import TZ

    start, end = data.start_at.astimezone(TZ), data.end_at.astimezone(TZ)
    if (
        start.weekday() != 0
        or start.hour
        or start.minute
        or minutes(start, end) != 10080
    ):
        raise HTTPException(
            422, "Đợt lập lịch phải là một tuần, bắt đầu 00:00 thứ Hai tại Việt Nam."
        )
    branch = svc.lock_branch(db, user)
    p = m.Period(branch_id=user.branch_id, **data.model_dump())
    db.add(p)
    db.flush()
    branch.revision += 1
    svc.audit(db, user, "period.create", p.id)
    return {"id": p.id}


@router.patch("/periods/{pid}")
def period_update(
    pid: str, data: s.PeriodUpdate, user=Depends(manager), db=Depends(get_db)
):
    if data.deadline.tzinfo is None:
        raise HTTPException(422, "Deadline phải có múi giờ.")
    branch = svc.lock_branch(db, user)
    svc.expected(branch.revision, data.revision)
    p = svc.scoped(db, m.Period, pid, user.branch_id)
    if db.get(m.RegistrationReview, pid):
        raise HTTPException(
            409, "Mở lại đăng ký tại trang Duyệt lịch làm việc để giữ lịch sử."
        )
    p.deadline, p.registration_open = data.deadline, data.registration_open
    branch.revision += 1
    svc.audit(db, user, "period.registration", pid)
    return {"ok": True, "revision": branch.revision}


@router.get("/periods/{pid}/shifts")
def shifts(pid: str, user=Depends(actor), db=Depends(get_db)):
    svc.scoped(db, m.Period, pid, user.branch_id)
    return [
        svc.shift_dict(db, x)
        for x in db.scalars(
            select(m.Shift)
            .where(m.Shift.period_id == pid)
            .order_by(m.Shift.start_at, m.Shift.id)
        ).all()
    ]


def template_dict(x):
    return {
        k: getattr(x, k)
        for k in [
            "id",
            "name",
            "start_minute",
            "end_minute",
            "requirements",
            "version",
            "settings",
        ]
    }


def check_requirement_references(db, branch_id, requirements):
    for req in requirements:
        for sid in req.skills:
            svc.scoped(db, m.Skill, sid, branch_id)
        if req.position_id:
            position = svc.scoped(db, m.CatalogEntry, req.position_id, branch_id)
            if position.kind != "position":
                raise HTTPException(422, "Danh mục đã chọn không phải chức vụ.")


def check_template_department(db, branch, data):
    if 0 < data.end_minute <= data.start_minute:
        from .owner_settings import require_overnight

        require_overnight(db, branch.id)
    if data.settings.department_id:
        department = db.get(m.Department, data.settings.department_id)
        if (
            not department
            or not branch.organization_id
            or department.organization_id != branch.organization_id
        ):
            raise HTTPException(404, "Không tìm thấy bộ phận trong doanh nghiệp.")


@router.get("/shift-templates")
def templates(user=Depends(manager), db=Depends(get_db)):
    branch = db.get(m.Branch, user.branch_id)

    def load():
        return sorted(
            [
                template_dict(x)
                for x in db.scalars(
                    select(m.ShiftTemplate)
                    .where(m.ShiftTemplate.branch_id == user.branch_id)
                    .order_by(m.ShiftTemplate.name)
                )
            ],
            key=lambda item: item["settings"].get("sort_order", 1),
        )

    return reference_cache(user.branch_id, branch.revision, "templates", load)


@router.post("/shift-templates", status_code=201)
def template_create(data: s.TemplateCreate, user=Depends(manager), db=Depends(get_db)):
    branch = svc.lock_branch(db, user)
    branch.revision += 1
    check_requirement_references(db, branch.id, data.requirements)
    check_template_department(db, branch, data)
    item = m.ShiftTemplate(branch_id=user.branch_id, **data.model_dump())
    db.add(item)
    db.flush()
    svc.audit(db, user, "template.create", item.id)
    return template_dict(item)


@router.patch("/shift-templates/{tid}")
def template_update(
    tid: str, data: s.TemplateUpdate, user=Depends(manager), db=Depends(get_db)
):
    branch = svc.lock_branch(db, user)
    branch.revision += 1
    item = svc.scoped(db, m.ShiftTemplate, tid, user.branch_id)
    svc.expected(item.version, data.version)
    check_requirement_references(db, branch.id, data.requirements)
    if "settings" not in data.model_fields_set:
        try:
            data = s.TemplateUpdate.model_validate(
                {**data.model_dump(), "settings": item.settings}
            )
        except ValueError as error:
            raise HTTPException(
                422, "Giờ ca không phù hợp với thiết lập hiện tại."
            ) from error
    check_template_department(db, branch, data)
    for key, value in data.model_dump(exclude={"version"}).items():
        setattr(item, key, value)
    item.version += 1
    svc.audit(db, user, "template.update", tid)
    return template_dict(item)


@router.delete("/shift-templates/{tid}")
def template_delete(tid: str, version: int, user=Depends(manager), db=Depends(get_db)):
    branch = svc.lock_branch(db, user)
    branch.revision += 1
    item = svc.scoped(db, m.ShiftTemplate, tid, user.branch_id)
    svc.expected(item.version, version)
    db.delete(item)
    svc.audit(db, user, "template.delete", tid)
    return {"ok": True}


@router.post("/periods/{pid}/shifts", status_code=201)
def shift_create(
    pid: str, data: s.ShiftCreate, user=Depends(manager), db=Depends(get_db)
):
    branch = svc.lock_branch(db, user)
    p = svc.scoped(db, m.Period, pid, user.branch_id)
    from .owner_settings import check_overnight, schedule_window

    schedule_window(db, user.branch_id, p.start_at)
    check_overnight(db, branch.id, data.start_at, data.end_at)
    if (
        not p.start_at <= data.start_at < p.end_at
        or minutes(data.start_at, data.end_at) > 1440
    ):
        raise HTTPException(422, "Ca phải bắt đầu trong tuần và không dài quá 24 giờ.")
    if db.scalar(
        select(m.Schedule).where(
            m.Schedule.period_id == pid, m.Schedule.state == "published"
        )
    ):
        raise HTTPException(
            409,
            "Tuần đã công bố. Hãy tạo tuần khác; không thêm ca vào lịch đã công bố.",
        )
    check_requirement_references(db, branch.id, data.requirements)
    shift = m.Shift(
        period_id=pid, label=data.label, start_at=data.start_at, end_at=data.end_at
    )
    db.add(shift)
    db.flush()
    for req in data.requirements:
        db.add(m.Requirement(shift_id=shift.id, **req.model_dump()))
    branch.revision += 1
    svc.audit(db, user, "shift.create", shift.id)
    db.flush()
    return svc.shift_dict(db, shift)


def validate_shift_staffing(db, schedule, branch, shift, employees):
    result = svc.check_rules(db, schedule, branch)
    unavailable = {
        issue["employee_id"]
        for issue in result["violations"]
        if issue.get("shift_id") == shift.id and issue["message"] == AVAILABILITY_REASON
    }
    affected = [employee for employee in employees if employee.id in unavailable]
    if affected:
        start = shift.start_at.astimezone(TZ)
        end = shift.end_at.astimezone(TZ)
        day_start = start.replace(hour=0, minute=0, second=0, microsecond=0)
        day_end = end.replace(hour=0, minute=0, second=0, microsecond=0)
        if end > day_end:
            day_end += timedelta(days=1)
        intervals = db.scalars(
            select(m.Availability)
            .where(
                m.Availability.employee_id.in_([employee.id for employee in affected]),
                m.Availability.start_at < day_end,
                m.Availability.end_at > day_start,
            )
            .order_by(m.Availability.start_at, m.Availability.end_at)
        ).all()
        end_label = end.strftime(
            "%H:%M" if end.date() == start.date() else "%H:%M %d/%m"
        )
        details = []
        for employee in affected:
            windows = [
                f"{max(interval.start_at, day_start).astimezone(TZ):%d/%m %H:%M}–"
                f"{min(interval.end_at, day_end).astimezone(TZ):%d/%m %H:%M}"
                for interval in intervals
                if interval.employee_id == employee.id
            ]
            status = (
                f"Giờ rảnh đã lưu: {', '.join(windows)}."
                if windows
                else "Chưa có giờ rảnh đã lưu trong ngày của ca."
            )
            details.append(
                f"{employee.name} chưa có giờ rảnh đăng ký phủ toàn bộ ca "
                f"{start:%d/%m/%Y %H:%M}–{end_label}. {status}"
            )
        raise HTTPException(
            422,
            {
                "message": (
                    " ".join(details)
                    + " Hãy kiểm tra đợt Đăng ký ca của tuần này hoặc chọn giờ đã đăng ký."
                ),
                "violations": result["violations"],
                "shortage": result["shortage"],
            },
        )
    svc.demand_valid(result)


@router.post("/periods/{pid}/extra-shifts", status_code=201)
def extra_shift_create(
    pid: str,
    data: s.ExtraShiftCreate,
    key: str = Header(default="", alias="Idempotency-Key"),
    user=Depends(manager),
    db=Depends(get_db),
):
    branch = svc.lock_branch(db, user)

    def execute():
        period = svc.scoped(db, m.Period, pid, user.branch_id)
        from .owner_settings import check_overnight, schedule_window

        schedule_window(db, branch.id, period.start_at)
        check_overnight(db, branch.id, data.start_at, data.end_at)
        if (
            not period.start_at <= data.start_at < period.end_at
            or minutes(data.start_at, data.end_at) > 1440
        ):
            raise HTTPException(
                422, "Ca phải bắt đầu trong tuần và không dài quá 24 giờ."
            )
        versions = db.scalars(
            select(m.Schedule).where(m.Schedule.period_id == pid)
        ).all()
        schedule = next((item for item in versions if item.state == "draft"), None)
        published = next((item for item in versions if item.state == "published"), None)
        if published and (
            schedule is None or "shifts" not in (published.publication_snapshot or {})
        ):
            raise HTTPException(409, "Cần bản điều chỉnh hợp lệ để thêm ca phát sinh.")
        employees = [
            svc.scoped(db, m.Employee, employee_id, branch.id)
            for employee_id in sorted(data.employee_ids)
        ]

        if schedule is None:
            schedule = svc.draft(db, period, branch)
            svc.audit(db, user, "schedule.draft", schedule.id)

        shift = m.Shift(
            period_id=pid,
            label=data.label,
            start_at=data.start_at,
            end_at=data.end_at,
            is_extra=True,
            settings={
                "overtime": data.overtime,
                "work_time_mode": data.work_time_mode,
            },
        )
        db.add(shift)
        db.flush()
        requirement = m.Requirement(
            shift_id=shift.id,
            label="Ca phát sinh",
            headcount=len(data.employee_ids),
            skills={},
        )
        db.add(requirement)
        db.flush()
        assignments = [
            m.Assignment(
                schedule_id=schedule.id,
                employee_id=employee_id,
                shift_id=shift.id,
                requirement_id=requirement.id,
                locked=True,
            )
            for employee_id in sorted(data.employee_ids)
        ]
        db.add_all(assignments)
        db.flush()
        validate_shift_staffing(db, schedule, branch, shift, employees)
        for assignment in assignments:
            svc.audit(db, user, "assignment.create", assignment.id)
        branch.revision += 1
        schedule.version += 1
        schedule.input_revision = branch.revision
        svc.audit(db, user, "shift.create", shift.id)
        return svc.shift_dict(db, shift)

    payload = {**data.model_dump(), "employee_ids": sorted(data.employee_ids)}
    if not data.overtime:
        del payload["overtime"]
    if data.work_time_mode == "scheduled":
        del payload["work_time_mode"]
    return idem(db, user, key, f"extra-shift:{branch.id}:{pid}", payload, execute)


@router.patch("/shifts/{sid}")
def shift_update(
    sid: str, data: s.ShiftUpdate, user=Depends(manager), db=Depends(get_db)
):
    branch = svc.lock_branch(db, user)
    shift = svc.scoped(db, m.Shift, sid, user.branch_id)
    svc.expected(shift.version, data.version)
    period = db.get(m.Period, shift.period_id)
    from .owner_settings import check_overnight, schedule_window

    schedule_window(db, user.branch_id, period.start_at)
    check_overnight(db, branch.id, data.start_at, data.end_at)
    if db.scalar(
        select(m.Assignment.id).where(m.Assignment.shift_id == sid)
    ) or db.scalar(
        select(m.Schedule.id).where(
            m.Schedule.period_id == period.id, m.Schedule.state == "published"
        )
    ):
        raise HTTPException(
            409, "Ca có lịch sử phân công hoặc tuần đã công bố; không đổi cấu trúc ca."
        )
    if (
        not period.start_at <= data.start_at < period.end_at
        or minutes(data.start_at, data.end_at) > 1440
    ):
        raise HTTPException(422, "Ca phải bắt đầu trong tuần và không dài quá 24 giờ.")
    check_requirement_references(db, branch.id, data.requirements)
    db.execute(delete(m.Requirement).where(m.Requirement.shift_id == sid))
    shift.label, shift.start_at, shift.end_at = data.label, data.start_at, data.end_at
    shift.version += 1
    for req in data.requirements:
        db.add(m.Requirement(shift_id=sid, **req.model_dump()))
    branch.revision += 1
    svc.audit(db, user, "shift.update", sid)
    db.flush()
    return svc.shift_dict(db, shift)


@router.delete("/shifts/{sid}")
def shift_delete(sid: str, version: int, user=Depends(manager), db=Depends(get_db)):
    branch = svc.lock_branch(db, user)
    shift = svc.scoped(db, m.Shift, sid, user.branch_id)
    from .owner_settings import schedule_window

    schedule_window(db, user.branch_id, db.get(m.Period, shift.period_id).start_at)
    svc.expected(shift.version, version)
    if db.scalar(select(m.Assignment).where(m.Assignment.shift_id == sid)):
        raise HTTPException(409, "Ca có lịch sử phân công, không được xóa.")
    if db.scalar(
        select(m.Schedule).where(
            m.Schedule.period_id == shift.period_id, m.Schedule.state == "published"
        )
    ):
        raise HTTPException(409, "Không được sửa ca trong tuần đã công bố.")
    db.execute(delete(m.Registration).where(m.Registration.shift_id == sid))
    db.execute(delete(m.Requirement).where(m.Requirement.shift_id == sid))
    db.delete(shift)
    branch.revision += 1
    svc.audit(db, user, "shift.delete", sid)
    return {"ok": True}


def registration_allowed(period, db, shift=None):
    from .registration_settings import allowed

    allowed(db, period, shift)
    if not period.registration_open or period.deadline <= m.now():
        raise HTTPException(409, "Đợt đăng ký đã đóng hoặc quá hạn.")


@router.get("/periods/{pid}/availability")
def availability(pid: str, user=Depends(actor), db=Depends(get_db)):
    from .authorization import employee_condition

    svc.scoped(db, m.Period, pid, user.branch_id)
    stmt = (
        select(m.Availability).where(m.Availability.period_id == pid).join(m.Employee)
    )
    if user.role == "employee" and not is_manager(user):
        stmt = stmt.where(m.Employee.user_id == user.id)
    else:
        stmt = stmt.where(
            m.Employee.branch_id == user.branch_id,
            employee_condition(db, m.Employee.id),
        )
    return [
        {
            "id": a.id,
            "employee_id": a.employee_id,
            "start_at": a.start_at,
            "end_at": a.end_at,
        }
        for a in db.scalars(stmt).all()
    ]


@router.put("/periods/{pid}/availability/me")
def availability_update(
    pid: str, data: s.AvailabilityInput, user=Depends(actor), db=Depends(get_db)
):
    branch = svc.lock_branch(db, user)
    svc.expected(branch.revision, data.revision)
    emp = own_employee(db, user)
    p = svc.scoped(db, m.Period, pid, user.branch_id)
    registration_allowed(p, db)
    for interval in data.intervals:
        if interval.start_at < p.start_at or interval.end_at > p.end_at + timedelta(
            days=1
        ):
            raise HTTPException(
                422, "Khoảng rảnh phải thuộc tuần, có thể kéo dài qua đêm cuối tuần."
            )
    db.execute(
        delete(m.Availability).where(
            m.Availability.period_id == pid, m.Availability.employee_id == emp.id
        )
    )
    for item in data.intervals:
        db.add(m.Availability(employee_id=emp.id, period_id=pid, **item.model_dump()))
    svc.preserve_published(db, branch)
    branch.revision += 1
    svc.audit(db, user, "availability.update", pid)
    return {"ok": True, "revision": branch.revision}


@router.get("/branches/{bid}/registrations")
def admin_registrations(
    bid: str, offset: int = Query(0, ge=0), user=Depends(actor), db=Depends(get_db)
):
    if user.role != "admin":
        raise HTTPException(403, "Chỉ quản trị viên được xem tổng hợp này.")
    if not db.get(m.Branch, bid):
        raise HTTPException(404, "Không tìm thấy cơ sở.")
    rows = db.execute(
        select(m.Registration, m.Employee, m.Shift)
        .join(m.Employee, m.Employee.id == m.Registration.employee_id)
        .join(m.Shift, m.Shift.id == m.Registration.shift_id)
        .join(m.Period, m.Period.id == m.Shift.period_id)
        .where(m.Employee.branch_id == bid, m.Period.branch_id == bid)
        .order_by(m.Shift.start_at.desc(), m.Employee.id, m.Shift.id)
        .offset(offset)
        .limit(100)
    ).all()
    return [
        {
            "employee_id": e.id,
            "employee_name": e.name,
            "shift_id": shift.id,
            "label": shift.label,
            "start_at": shift.start_at,
            "end_at": shift.end_at,
        }
        for _, e, shift in rows
    ]


@router.get("/periods/{pid}/registrations")
def period_registrations(pid: str, user=Depends(actor), db=Depends(get_db)):
    from .authorization import employee_condition

    svc.scoped(db, m.Period, pid, user.branch_id)
    rows = db.execute(
        select(m.Registration, m.Employee, m.Shift)
        .join(m.Employee, m.Employee.id == m.Registration.employee_id)
        .join(m.Shift, m.Shift.id == m.Registration.shift_id)
        .where(
            m.Shift.period_id == pid,
            m.Employee.branch_id == user.branch_id,
            employee_condition(db, m.Employee.id),
        )
    ).all()
    from .registration_settings import policy

    settings = policy(db, user.branch_id)
    own = own_employee(db, user).id if user.role != "owner" else None
    return [
        {
            "employee_id": e.id
            if user.role == "owner" or e.id == own or settings.show_names
            else "hidden",
            "employee_name": e.name
            if user.role == "owner" or e.id == own or settings.show_names
            else "Nhân viên đã đăng ký",
            "shift_id": shift.id,
            "label": shift.label,
            "start_at": shift.start_at,
            "end_at": shift.end_at,
        }
        for _, e, shift in rows
        if user.role == "owner"
        or e.id == own
        or settings.show_count
        or settings.show_names
    ]


@router.get("/periods/{pid}/registrations/me")
def my_registrations(pid: str, user=Depends(actor), db=Depends(get_db)):
    emp = own_employee(db, user)
    svc.scoped(db, m.Period, pid, user.branch_id)
    return list(
        db.scalars(
            select(m.Registration.shift_id)
            .join(m.Shift)
            .where(m.Registration.employee_id == emp.id, m.Shift.period_id == pid)
        ).all()
    )


@router.post("/shifts/{sid}/registrations/me")
def register(sid: str, user=Depends(actor), db=Depends(get_db)):
    branch = svc.lock_branch(db, user)
    emp = own_employee(db, user)
    shift = svc.scoped(db, m.Shift, sid, user.branch_id)
    p = db.get(m.Period, shift.period_id)
    registration_allowed(p, db, shift)
    from .registration_settings import check_shift, policy

    check_shift(db, shift, policy(db, user.branch_id), emp.id)
    if db.scalar(
        select(m.LeaveRequest.id).where(
            m.LeaveRequest.employee_id == emp.id,
            m.LeaveRequest.status == "approved",
            m.LeaveRequest.start_at < shift.end_at,
            m.LeaveRequest.end_at > shift.start_at,
        )
    ):
        raise HTTPException(422, "Ca trùng thời gian nghỉ đã được duyệt.")
    intervals = db.scalars(
        select(m.Availability).where(m.Availability.employee_id == emp.id)
    ).all()
    if not covered(
        [{"start_at": a.start_at, "end_at": a.end_at} for a in intervals],
        svc.shift_dict(db, shift),
    ):
        db.add(
            m.Availability(
                employee_id=emp.id,
                period_id=p.id,
                start_at=shift.start_at,
                end_at=shift.end_at,
            )
        )
        svc.preserve_published(db, branch)
        branch.revision += 1
    if not db.get(m.Registration, (emp.id, sid)):
        db.add(m.Registration(employee_id=emp.id, shift_id=sid))
        svc.audit(db, user, "registration.create", sid)
        branch.revision += 1
    return {"ok": True}


@router.delete("/shifts/{sid}/registrations/me")
def unregister(sid: str, user=Depends(actor), db=Depends(get_db)):
    branch = svc.lock_branch(db, user)
    emp = own_employee(db, user)
    shift = svc.scoped(db, m.Shift, sid, user.branch_id)
    registration_allowed(db.get(m.Period, shift.period_id), db, shift)
    db.execute(
        delete(m.Registration).where(
            m.Registration.employee_id == emp.id, m.Registration.shift_id == sid
        )
    )
    branch.revision += 1
    return {"ok": True}


def schedule_response(db, schedule):
    return {
        "id": schedule.id,
        "period_id": schedule.period_id,
        "revision": schedule.revision,
        "version": schedule.version,
        "input_revision": schedule.input_revision,
        "state": schedule.state,
        "staffing_overrides": schedule.staffing_overrides,
        "assignments": svc.schedule_assignments(db, schedule),
    }


@router.get("/periods/{pid}/schedules")
def schedules(pid: str, user=Depends(manager), db=Depends(get_db)):
    svc.scoped(db, m.Period, pid, user.branch_id)
    return [
        schedule_response(db, x)
        for x in db.scalars(
            select(m.Schedule)
            .where(m.Schedule.period_id == pid)
            .order_by(m.Schedule.revision.desc())
        ).all()
    ]


@router.post("/periods/{pid}/schedules", status_code=201)
def schedule_create(pid: str, user=Depends(manager), db=Depends(get_db)):
    branch = svc.lock_branch(db, user)
    period = svc.scoped(db, m.Period, pid, user.branch_id)
    old_draft = db.scalar(
        select(m.Schedule).where(
            m.Schedule.period_id == pid, m.Schedule.state == "draft"
        )
    )
    if old_draft:
        return schedule_response(db, old_draft)
    published = db.scalar(
        select(m.Schedule).where(
            m.Schedule.period_id == pid, m.Schedule.state == "published"
        )
    )
    new = svc.draft(db, period, branch, published)
    svc.audit(db, user, "schedule.draft", new.id)
    return schedule_response(db, new)


@router.post("/periods/{pid}/copy-schedule", status_code=201)
def copy_week(
    pid: str,
    data: s.ScheduleCopy,
    key: str = Header(default="", alias="Idempotency-Key"),
    user=Depends(manager),
    db=Depends(get_db),
):
    branch = svc.lock_branch(db, user)
    from .schedule_copy import copy_schedule

    return idem(
        db,
        user,
        key,
        f"schedule-copy:{branch.id}:{pid}",
        data.model_dump(),
        lambda: copy_schedule(db, user, branch, pid, data),
    )


def draft_only(schedule, version):
    if schedule.state != "draft":
        raise HTTPException(
            409, "Lịch công bố không thể sửa trực tiếp. Tạo bản nháp mới."
        )
    svc.expected(schedule.version, version)


@router.post("/schedules/{sid}/assignments")
def assign(sid: str, data: s.AssignInput, user=Depends(manager), db=Depends(get_db)):
    branch = svc.lock_branch(db, user)
    schedule = svc.scoped(db, m.Schedule, sid, user.branch_id)
    draft_only(schedule, data.version)
    from .owner_settings import schedule_window

    schedule_window(db, user.branch_id, db.get(m.Period, schedule.period_id).start_at)
    svc.scoped(db, m.Employee, data.employee_id, user.branch_id)
    req = svc.scoped(db, m.Requirement, data.requirement_id, user.branch_id)
    if db.get(m.Shift, req.shift_id).period_id != schedule.period_id:
        raise HTTPException(422, "Vị trí không thuộc tuần lập lịch.")
    item = m.Assignment(
        schedule_id=sid,
        employee_id=data.employee_id,
        shift_id=req.shift_id,
        requirement_id=req.id,
        locked=data.locked,
    )
    db.add(item)
    db.flush()
    svc.demand_valid(svc.check_rules(db, schedule, branch))
    schedule.version += 1
    schedule.input_revision = branch.revision
    svc.audit(db, user, "assignment.create", item.id)
    return schedule_response(db, schedule)


@router.post("/schedules/{sid}/additional-assignments")
def add_shift_employees(
    sid: str,
    data: s.AddShiftEmployees,
    key: str = Header(default="", alias="Idempotency-Key"),
    user=Depends(manager),
    db=Depends(get_db),
):
    branch = svc.lock_branch(db, user)

    def execute():
        schedule = svc.scoped(db, m.Schedule, sid, branch.id)
        draft_only(schedule, data.version)
        from .owner_settings import schedule_window

        schedule_window(db, branch.id, db.get(m.Period, schedule.period_id).start_at)
        req = svc.scoped(db, m.Requirement, data.requirement_id, branch.id)
        shift = db.get(m.Shift, req.shift_id)
        if shift.period_id != schedule.period_id:
            raise HTTPException(422, "Vị trí không thuộc tuần lập lịch.")
        existing = db.scalars(
            select(m.Assignment).where(
                m.Assignment.schedule_id == sid, m.Assignment.shift_id == shift.id
            )
        ).all()
        if data.employee_ids.intersection(a.employee_id for a in existing):
            raise HTTPException(422, "Nhân viên đã được phân công trong ca này.")
        employees = [
            svc.scoped(db, m.Employee, employee_id, branch.id)
            for employee_id in sorted(data.employee_ids)
        ]
        count = sum(a.requirement_id == req.id for a in existing) + len(
            data.employee_ids
        )
        if count > 50:
            raise HTTPException(422, "Mỗi vị trí nhận tối đa 50 nhân viên.")
        overrides = schedule.staffing_overrides
        if count > overrides.get(req.id, req.headcount):
            schedule.staffing_overrides = {**overrides, req.id: count}
            svc.audit(db, user, "schedule.staffing.update", schedule.id)
        for employee_id in sorted(data.employee_ids):
            item = m.Assignment(
                schedule_id=sid,
                employee_id=employee_id,
                shift_id=shift.id,
                requirement_id=req.id,
                locked=True,
            )
            db.add(item)
            db.flush()
            svc.audit(db, user, "assignment.create", item.id)
        validate_shift_staffing(db, schedule, branch, shift, employees)
        branch.revision += 1
        schedule.version += 1
        schedule.input_revision = branch.revision
        return schedule_response(db, schedule)

    payload = {**data.model_dump(), "employee_ids": sorted(data.employee_ids)}
    return idem(db, user, key, f"additional-assignments:{sid}", payload, execute)


@router.delete("/schedules/{sid}/assignments")
def clear_assignments(
    sid: str, version: int, user=Depends(manager), db=Depends(get_db)
):
    branch = svc.lock_branch(db, user)
    schedule = svc.scoped(db, m.Schedule, sid, user.branch_id)
    draft_only(schedule, version)
    from .owner_settings import schedule_window

    schedule_window(db, user.branch_id, db.get(m.Period, schedule.period_id).start_at)
    removed = db.execute(
        delete(m.Assignment).where(m.Assignment.schedule_id == schedule.id)
    ).rowcount
    if removed:
        schedule.version += 1
        schedule.input_revision = branch.revision
        svc.audit(db, user, f"assignment.clear:{removed}", schedule.id)
    return {"removed": removed, "version": schedule.version}


@router.delete("/schedules/{sid}/assignments/{aid}")
def unassign(
    sid: str, aid: str, version: int, user=Depends(manager), db=Depends(get_db)
):
    branch = svc.lock_branch(db, user)
    schedule = svc.scoped(db, m.Schedule, sid, user.branch_id)
    draft_only(schedule, version)
    from .owner_settings import schedule_window

    schedule_window(db, user.branch_id, db.get(m.Period, schedule.period_id).start_at)
    item = svc.scoped(db, m.Assignment, aid, user.branch_id)
    if item.schedule_id != sid:
        raise HTTPException(404, "Không tìm thấy phân công.")
    db.delete(item)
    schedule.version += 1
    schedule.input_revision = branch.revision
    svc.audit(db, user, "assignment.delete", aid)
    return {"ok": True}


@router.post("/schedules/{sid}/validate")
def validate_schedule(sid: str, user=Depends(manager), db=Depends(get_db)):
    schedule = svc.scoped(db, m.Schedule, sid, user.branch_id)
    return svc.check_rules(db, schedule, db.get(m.Branch, user.branch_id), True)


@router.post("/schedules/{sid}/publish")
def publish_schedule(
    sid: str,
    data: s.PublishInput,
    key: str = Header(default="", alias="Idempotency-Key"),
    user=Depends(manager),
    db=Depends(get_db),
):
    branch = svc.lock_branch(db, user)

    def execute():
        schedule = svc.scoped(db, m.Schedule, sid, user.branch_id)
        draft_only(schedule, data.version)
        from .owner_settings import schedule_window

        schedule_window(
            db, user.branch_id, db.get(m.Period, schedule.period_id).start_at
        )
        svc.expected(branch.revision, data.input_revision)
        svc.publish(db, schedule, branch, user)
        return schedule_response(db, schedule)

    return idem(db, user, key, f"publish:{sid}", data.model_dump(), execute)


@router.get("/me/schedule")
def my_schedule(pid: str | None = None, user=Depends(actor), db=Depends(get_db)):
    emp = own_employee(db, user)
    stmt = select(m.ActiveAssignment).where(m.ActiveAssignment.employee_id == emp.id)
    if pid:
        svc.scoped(db, m.Period, pid, user.branch_id)
        stmt = stmt.where(m.ActiveAssignment.period_id == pid)
    return [
        {
            "assignment_id": a.assignment_id,
            "shift": svc.shift_dict(
                db, db.get(m.Shift, db.get(m.Assignment, a.assignment_id).shift_id)
            ),
            "requirement_id": db.get(m.Assignment, a.assignment_id).requirement_id,
            "teammates": [
                {"employee_id": e.id, "name": e.name}
                for e in db.scalars(
                    select(m.Employee)
                    .join(
                        m.ActiveAssignment,
                        m.ActiveAssignment.employee_id == m.Employee.id,
                    )
                    .join(
                        m.Assignment,
                        m.Assignment.id == m.ActiveAssignment.assignment_id,
                    )
                    .where(
                        m.Assignment.shift_id
                        == db.get(m.Assignment, a.assignment_id).shift_id,
                        m.Employee.branch_id == user.branch_id,
                        m.Employee.id != emp.id,
                    )
                    .order_by(m.Employee.name)
                ).all()
            ],
            "coworkers": list(
                db.scalars(
                    select(m.Employee.name)
                    .join(
                        m.ActiveAssignment,
                        m.ActiveAssignment.employee_id == m.Employee.id,
                    )
                    .join(
                        m.Assignment,
                        m.Assignment.id == m.ActiveAssignment.assignment_id,
                    )
                    .where(
                        m.Assignment.shift_id
                        == db.get(m.Assignment, a.assignment_id).shift_id,
                        m.Employee.branch_id == user.branch_id,
                        m.Employee.id != emp.id,
                    )
                    .order_by(m.Employee.name)
                ).all()
            ),
        }
        for a in db.scalars(stmt.order_by(m.ActiveAssignment.start_at)).all()
    ]


@router.get("/me/schedule/shared")
def my_shared_schedule(pid: str, user=Depends(actor), db=Depends(get_db)):
    """Published assignment projection for coworkers in the actor's branch."""
    own_employee(db, user)
    svc.scoped(db, m.Period, pid, user.branch_id)
    rows = db.execute(
        select(m.ActiveAssignment, m.Employee)
        .join(m.Employee, m.Employee.id == m.ActiveAssignment.employee_id)
        .join(m.Assignment, m.Assignment.id == m.ActiveAssignment.assignment_id)
        .join(m.Schedule, m.Schedule.id == m.Assignment.schedule_id)
        .where(
            m.ActiveAssignment.period_id == pid,
            m.ActiveAssignment.branch_id == user.branch_id,
            m.Schedule.state == "published",
            m.Employee.active.is_(True),
        )
        .order_by(m.ActiveAssignment.start_at, m.Employee.name)
    ).all()
    result = []
    for active, employee in rows:
        assignment = db.get(m.Assignment, active.assignment_id)
        shift = db.get(m.Shift, assignment.shift_id)
        result.append(
            {
                "assignment_id": assignment.id,
                "employee_id": employee.id,
                "employee_name": employee.name,
                "department_id": employee.department_id,
                "department_name": (
                    db.get(m.Department, employee.department_id).name
                    if employee.department_id
                    and db.get(m.Department, employee.department_id)
                    else "Chưa phân bộ phận"
                ),
                "requirement_id": assignment.requirement_id,
                "shift": svc.shift_dict(db, shift),
            }
        )
    return result


@router.get("/periods/{pid}/swap-options")
def swap_options(pid: str, user=Depends(actor), db=Depends(get_db)):
    emp = own_employee(db, user)
    svc.scoped(db, m.Period, pid, user.branch_id)
    rows = db.scalars(
        select(m.ActiveAssignment).where(
            m.ActiveAssignment.period_id == pid,
            m.ActiveAssignment.employee_id != emp.id,
        )
    ).all()
    return [
        {
            "assignment_id": a.assignment_id,
            "employee_id": a.employee_id,
            "employee_name": db.get(m.Employee, a.employee_id).name,
            "shift": svc.shift_dict(
                db, db.get(m.Shift, db.get(m.Assignment, a.assignment_id).shift_id)
            ),
        }
        for a in rows
    ]


def swap_response(db, x):
    from .approval_workflows import progress

    source, target = (
        db.get(m.Assignment, x.source_id),
        db.get(m.Assignment, x.target_id),
    )
    return {
        "id": x.id,
        "requester_id": x.requester_id,
        "workflow": progress(db, "swap", x),
        "recipient_id": x.recipient_id,
        "requester_name": db.get(m.Employee, x.requester_id).name,
        "recipient_name": db.get(m.Employee, x.recipient_id).name,
        "source_shift": svc.shift_dict(db, db.get(m.Shift, source.shift_id)),
        "target_shift": svc.shift_dict(db, db.get(m.Shift, target.shift_id)),
        "status": x.status,
        "version": x.version,
        "reason": x.reason,
        "created_at": x.created_at,
    }


@router.get("/swap-requests")
def swaps(
    page: int = Query(1, ge=1),
    page_size: int = Query(100, ge=1, le=100),
    user=Depends(actor),
    db=Depends(get_db),
):
    stmt = select(m.Swap).where(m.Swap.branch_id == user.branch_id)
    if user.role == "employee" and not is_manager(user):
        emp = own_employee(db, user)
        stmt = stmt.where(
            (m.Swap.requester_id == emp.id) | (m.Swap.recipient_id == emp.id)
        )
    return [
        swap_response(db, x)
        for x in db.scalars(
            stmt.order_by(m.Swap.created_at.desc(), m.Swap.id)
            .offset((page - 1) * page_size)
            .limit(page_size)
        ).all()
    ]


@router.post("/swap-requests", status_code=201)
def swap_create(data: s.SwapCreate, user=Depends(actor), db=Depends(get_db)):
    svc.lock_branch(db, user)
    emp = own_employee(db, user)
    a, b = (
        svc.scoped(db, m.Assignment, data.source_id, user.branch_id),
        svc.scoped(db, m.Assignment, data.target_id, user.branch_id),
    )
    if a.employee_id != emp.id or b.employee_id == emp.id:
        raise HTTPException(
            403, "Chỉ gửi yêu cầu từ ca của mình đến một nhân viên khác."
        )
    if (
        a.schedule_id != b.schedule_id
        or db.get(m.Schedule, a.schedule_id).state != "published"
    ):
        raise HTTPException(409, "Hai ca phải thuộc cùng lịch công bố hiện hành.")
    if (
        min(db.get(m.Shift, a.shift_id).start_at, db.get(m.Shift, b.shift_id).start_at)
        <= m.now()
    ):
        raise HTTPException(409, "Chỉ đổi được ca chưa bắt đầu.")
    pending = db.scalar(
        select(m.Swap).where(
            m.Swap.status.in_(["awaiting_recipient", "awaiting_manager"]),
            (m.Swap.source_id.in_([a.id, b.id]) | m.Swap.target_id.in_([a.id, b.id])),
        )
    )
    if pending:
        raise HTTPException(409, "Một trong hai ca đang có yêu cầu đổi chờ xử lý.")
    item = m.Swap(
        branch_id=user.branch_id,
        requester_id=emp.id,
        recipient_id=b.employee_id,
        source_id=a.id,
        target_id=b.id,
        reason=data.reason,
    )
    db.add(item)
    db.flush()
    svc.notify(db, b.employee_id, f"{emp.name} gửi yêu cầu đổi ca với bạn.")
    svc.audit(db, user, "swap.create", item.id)
    return swap_response(db, item)


@router.post("/swap-requests/{rid}/{action}")
def swap_action(
    rid: str,
    action: str,
    data: s.Version,
    key: str = Header(default="", alias="Idempotency-Key"),
    user=Depends(actor),
    db=Depends(get_db),
):
    branch = svc.lock_branch(db, user)

    def execute():
        item = svc.scoped(db, m.Swap, rid, user.branch_id)
        svc.expected(item.version, data.version)
        a, b = (
            db.get(m.Assignment, item.source_id),
            db.get(m.Assignment, item.target_id),
        )
        if not is_manager(user):
            emp = own_employee(db, user)
            if emp.id not in [item.requester_id, item.recipient_id]:
                raise HTTPException(404, "Không tìm thấy yêu cầu.")
        if item.status not in ["awaiting_recipient", "awaiting_manager"]:
            raise HTTPException(409, "Yêu cầu đã kết thúc.")
        old = db.get(m.Schedule, a.schedule_id)
        if (
            old.state != "published"
            or min(
                db.get(m.Shift, a.shift_id).start_at,
                db.get(m.Shift, b.shift_id).start_at,
            )
            <= m.now()
        ):
            raise HTTPException(
                409, "Ca đã bắt đầu hoặc lịch đã thay đổi. Hãy tạo yêu cầu mới."
            )
        if action == "accept":
            if (
                user.role != "employee"
                or own_employee(db, user).id != item.recipient_id
            ):
                raise HTTPException(403, "Chỉ người nhận được đồng ý.")
            if item.status != "awaiting_recipient":
                raise HTTPException(409, "Yêu cầu không ở bước chờ người nhận.")
            item.status = "awaiting_manager"
        elif action == "approve":
            if not is_manager(user):
                raise HTTPException(403, "Chỉ quản lý được duyệt.")
            if user.role == "employee" and own_employee(db, user).id in [
                item.requester_id,
                item.recipient_id,
            ]:
                raise HTTPException(
                    403, "Không tự duyệt yêu cầu đổi ca có mình tham gia."
                )
            if item.status != "awaiting_manager":
                raise HTTPException(409, "Người nhận chưa đồng ý.")
            if db.scalar(
                select(m.Schedule).where(
                    m.Schedule.period_id == old.period_id, m.Schedule.state == "draft"
                )
            ):
                raise HTTPException(
                    409,
                    "Tuần đang có bản điều chỉnh. Hoàn tất bản điều chỉnh và tạo lại yêu cầu trước khi đổi ca.",
                )
            from .approval_workflows import gate_decision

            if not gate_decision(
                db, user, item, "swap", "approve", "Duyệt bước đổi ca"
            ):
                return swap_response(db, item)
            new = svc.draft(db, db.get(m.Period, old.period_id), branch, old)
            rows = db.scalars(
                select(m.Assignment).where(m.Assignment.schedule_id == new.id)
            ).all()
            first = next(
                x
                for x in rows
                if x.employee_id == a.employee_id and x.shift_id == a.shift_id
            )
            second = next(
                x
                for x in rows
                if x.employee_id == b.employee_id and x.shift_id == b.shift_id
            )
            # Delete both before replacing so the unique constraint is never transiently violated.
            db.delete(first)
            db.delete(second)
            db.flush()
            db.add_all(
                [
                    m.Assignment(
                        schedule_id=new.id,
                        employee_id=b.employee_id,
                        shift_id=a.shift_id,
                        requirement_id=a.requirement_id,
                    ),
                    m.Assignment(
                        schedule_id=new.id,
                        employee_id=a.employee_id,
                        shift_id=b.shift_id,
                        requirement_id=b.requirement_id,
                    ),
                ]
            )
            # Exclude this swap from pending requests expired by publication.
            # Both updates roll back together if schedule validation fails.
            item.status = "approved"
            db.flush()
            svc.publish(db, new, branch, user)
        elif action == "reject":
            if not is_manager(user) and own_employee(db, user).id != item.recipient_id:
                raise HTTPException(403, "Chỉ người nhận hoặc quản lý được từ chối.")
            from .approval_workflows import gate_decision

            recipient = db.get(m.Employee, item.recipient_id)
            gate_decision(
                db,
                user,
                item,
                "swap",
                "cancel" if recipient.user_id == user.id else "reject",
                "Từ chối hoặc rút đồng ý đổi ca",
            )
            item.status = "rejected"
        elif action == "cancel":
            if (
                user.role != "employee"
                or own_employee(db, user).id != item.requester_id
            ):
                raise HTTPException(403, "Chỉ người gửi được hủy.")
            from .approval_workflows import gate_decision

            gate_decision(db, user, item, "swap", "cancel", "Người gửi hủy đổi ca")
            item.status = "cancelled"
        else:
            raise HTTPException(404, "Thao tác không tồn tại.")
        item.version += 1
        if action == "accept":
            from .approval_workflows import start_case

            start_case(db, user, item, "swap")
        svc.audit(db, user, f"swap.{action}", item.id)
        svc.notify(db, item.requester_id, f"Yêu cầu đổi ca cập nhật: {item.status}.")
        svc.notify(db, item.recipient_id, f"Yêu cầu đổi ca cập nhật: {item.status}.")
        return swap_response(db, item)

    return idem(db, user, key, f"swap:{rid}:{action}", data.model_dump(), execute)


@router.post("/schedules/{sid}/optimization-jobs", status_code=202)
def job_create(
    sid: str,
    data: s.JobCreate,
    key: str = Header(default="", alias="Idempotency-Key"),
    user=Depends(manager),
    db=Depends(get_db),
):
    branch = svc.lock_branch(db, user)

    def execute():
        schedule = svc.scoped(db, m.Schedule, sid, user.branch_id)
        draft_only(schedule, data.version)
        from .owner_settings import schedule_window

        schedule_window(
            db, user.branch_id, db.get(m.Period, schedule.period_id).start_at
        )
        running = db.scalar(
            select(func.count())
            .select_from(m.Job)
            .where(
                m.Job.branch_id == branch.id, m.Job.status.in_(["queued", "running"])
            )
        )
        if running >= 3:
            raise HTTPException(429, "Đang có nhiều tác vụ tối ưu. Vui lòng chờ.")
        snap = svc.snapshot(db, db.get(m.Period, schedule.period_id), branch, schedule)
        snap["current_assignments"] = svc.schedule_assignments(db, schedule)
        snap["locked"] = [a for a in snap["current_assignments"] if a["locked"]]
        snap["diagnostic"] = data.diagnostic
        job = m.Job(
            branch_id=branch.id,
            schedule_id=sid,
            owner_id=user.id,
            input_revision=branch.revision,
            schedule_version=schedule.version,
            snapshot=snap,
        )
        db.add(job)
        db.flush()
        svc.audit(db, user, "optimization.create", job.id)
        return {"id": job.id, "status": job.status}

    return idem(db, user, key, f"job:{sid}", data.model_dump(), execute)


@router.get("/optimization-jobs/{jid}")
def job_get(jid: str, user=Depends(manager), db=Depends(get_db)):
    job = svc.scoped(db, m.Job, jid, user.branch_id)
    return {
        "id": job.id,
        "status": job.status,
        "result": job.result,
        "created_at": job.created_at,
    }


@router.post("/optimization-jobs/{jid}/apply")
def job_apply(
    jid: str,
    data: s.Version,
    key: str = Header(default="", alias="Idempotency-Key"),
    user=Depends(manager),
    db=Depends(get_db),
):
    branch = svc.lock_branch(db, user)

    def execute():
        job = svc.scoped(db, m.Job, jid, user.branch_id)
        schedule = svc.scoped(db, m.Schedule, job.schedule_id, user.branch_id)
        draft_only(schedule, data.version)
        from .owner_settings import schedule_window

        schedule_window(
            db, user.branch_id, db.get(m.Period, schedule.period_id).start_at
        )
        if (
            job.status != "completed"
            or not job.result
            or job.result.get("solver_status") not in ["OPTIMAL", "FEASIBLE"]
        ):
            raise HTTPException(409, "Tác vụ chưa có kết quả hợp lệ.")
        svc.expected(branch.revision, job.input_revision)
        svc.expected(schedule.version, job.schedule_version)
        svc.demand_valid(
            svc.check_rules(db, schedule, branch, items=job.result["assignments"])
        )
        db.execute(delete(m.Assignment).where(m.Assignment.schedule_id == schedule.id))
        for item in job.result["assignments"]:
            db.add(
                m.Assignment(
                    schedule_id=schedule.id,
                    employee_id=item["employee_id"],
                    shift_id=item["shift_id"],
                    requirement_id=item["requirement_id"],
                    locked=item.get("locked", False),
                )
            )
        schedule.version += 1
        schedule.input_revision = branch.revision
        svc.audit(db, user, "optimization.apply", job.id)
        db.flush()
        return schedule_response(db, schedule)

    return idem(db, user, key, f"apply:{jid}", data.model_dump(), execute)


@router.post("/recommendations")
def recommendations(
    data: s.RecommendationInput, user=Depends(manager), db=Depends(get_db)
):
    from .ai import recommend, input_hash

    branch = svc.lock_branch(db, user)
    schedule = svc.scoped(db, m.Schedule, data.schedule_id, branch.id)
    req = svc.scoped(db, m.Requirement, data.requirement_id, branch.id)
    if db.get(m.Shift, req.shift_id).period_id != schedule.period_id:
        raise HTTPException(422, "Ca không thuộc lịch.")
    count = db.scalar(
        select(func.count())
        .select_from(m.AIUsage)
        .where(
            m.AIUsage.branch_id == branch.id,
            m.AIUsage.created_at > m.now() - timedelta(days=1),
        )
    )
    if count >= 100:
        raise HTTPException(429, "Đã đạt giới hạn 100 lượt gợi ý/ngày.")
    snapshot = svc.snapshot(db, db.get(m.Period, schedule.period_id), branch, schedule)
    assignments = svc.schedule_assignments(db, schedule)
    requirement_id = req.id
    employee_identity = {
        employee_id: {"employee_code": code, "employee_name": name}
        for employee_id, code, name in db.execute(
            select(m.Employee.id, m.Employee.code, m.Employee.name).where(
                m.Employee.branch_id == branch.id
            )
        )
    }
    usage = m.AIUsage(branch_id=branch.id, mode="reserved")
    db.add(usage)
    db.flush()
    usage_id = usage.id
    # Reserve quota atomically, then release branch lock before external I/O.
    db.commit()
    result = recommend(
        snapshot, assignments, requirement_id, employee_identity=employee_identity
    )
    # External I/O runs without a database lock. Recheck live authority and facts
    # before releasing names or advice; normal assignment validation still applies.
    branch = svc.lock_branch(db, user)
    schedule = svc.scoped(db, m.Schedule, data.schedule_id, branch.id)
    current_snapshot = svc.snapshot(
        db, db.get(m.Period, schedule.period_id), branch, schedule
    )
    current_assignments = svc.schedule_assignments(db, schedule)
    if input_hash(current_snapshot, current_assignments, requirement_id) != input_hash(
        snapshot, assignments, requirement_id
    ):
        raise HTTPException(
            409, "Dữ liệu lịch đã thay đổi trong lúc gợi ý; hãy thử lại."
        )
    for item in result["candidates"]:
        item["name"] = employee_identity[item["candidate_id"]]["employee_name"]
    db.get(m.AIUsage, usage_id).mode = result["mode"]
    return result


@router.get("/reports")
def reports(pid: str, user=Depends(actor), db=Depends(get_db)):
    period = svc.scoped(db, m.Period, pid, user.branch_id)
    stmt = select(m.Employee).where(m.Employee.branch_id == user.branch_id)
    if user.role == "employee" and not is_manager(user):
        stmt = stmt.where(m.Employee.user_id == user.id)
    rows = []
    for emp in db.scalars(stmt.order_by(m.Employee.name)).all():
        allocated = db.scalars(
            select(m.ActiveAssignment).where(
                m.ActiveAssignment.period_id == pid,
                m.ActiveAssignment.employee_id == emp.id,
            )
        ).all()
        total = sum(
            max(
                0,
                minutes(max(a.start_at, period.start_at), min(a.end_at, period.end_at)),
            )
            for a in allocated
        )
        rows.append(
            {
                "id": emp.id,
                "name": emp.name,
                "code": emp.code,
                "minutes": total,
                "shifts": len(allocated),
                "target_minutes": emp.target_minutes,
            }
        )
    published = db.scalar(
        select(m.Schedule).where(
            m.Schedule.period_id == pid, m.Schedule.state == "published"
        )
    )
    return {
        "items": rows,
        "total_minutes": sum(x["minutes"] for x in rows),
        "total_assignments": sum(x["shifts"] for x in rows),
        "published_revision": published.revision if published else None,
    }


@router.get("/notifications/unread-count")
def unread_count(user=Depends(actor), db=Depends(get_db)):
    return db.scalar(
        select(func.count())
        .select_from(m.Notification)
        .where(m.Notification.user_id == user.id, m.Notification.read.is_(False))
    )


@router.get("/notifications")
def notifications(user=Depends(actor), db=Depends(get_db)):
    return [
        {
            "id": n.id,
            "message": n.message,
            "read": n.read,
            "created_at": n.created_at,
            "event_key": n.event_key,
        }
        for n in db.scalars(
            select(m.Notification)
            .where(m.Notification.user_id == user.id)
            .order_by(m.Notification.created_at.desc())
            .limit(100)
        ).all()
    ]


@router.patch("/notifications/read-all")
def notifications_read_all(user=Depends(actor), db=Depends(get_db)):
    items = db.scalars(
        select(m.Notification).where(
            m.Notification.user_id == user.id,
            m.Notification.read.is_(False),
        )
    ).all()
    for item in items:
        item.read = True
    db.commit()
    return {"ok": True, "updated": len(items)}


@router.patch("/notifications/{nid}")
def notification_read(nid: str, user=Depends(actor), db=Depends(get_db)):
    item = db.get(m.Notification, nid)
    if not item or item.user_id != user.id:
        raise HTTPException(404, "Không tìm thấy thông báo.")
    item.read = True
    db.commit()
    return {"ok": True}


@router.get("/settings-snapshot")
def settings_snapshot(
    pid: str | None = None, user=Depends(manager), db=Depends(get_db)
):
    branch = svc.lock_branch(db, user)
    period = svc.scoped(db, m.Period, pid, user.branch_id) if pid else None
    return {
        "policy": {
            "revision": branch.revision,
            "rest_minutes": branch.rest_minutes,
            "daily_minutes": branch.daily_minutes,
        },
        "registration": {
            "id": period.id,
            "deadline": period.deadline,
            "registration_open": period.registration_open,
            "revision": branch.revision,
        }
        if period
        else None,
    }


@router.put("/policy")
def policy(data: s.PolicyUpdate, user=Depends(owner), db=Depends(get_db)):
    branch = svc.lock_branch(db, user)
    svc.expected(branch.revision, data.revision)
    branch.rest_minutes, branch.daily_minutes = data.rest_minutes, data.daily_minutes
    svc.preserve_published(db, branch)
    branch.revision += 1
    svc.audit(db, user, "policy.update", branch.id)
    return {
        "ok": True,
        "revision": branch.revision,
        "rest_minutes": branch.rest_minutes,
        "daily_minutes": branch.daily_minutes,
    }


@router.get("/audit")
def audit_log(user=Depends(manager), db=Depends(get_db)):
    return [
        {
            "id": a.id,
            "action": a.action,
            "resource_id": a.resource_id,
            "created_at": a.created_at,
            "actor": db.get(m.User, a.actor_id).name,
        }
        for a in db.scalars(
            select(m.Audit)
            .where(m.Audit.branch_id == user.branch_id)
            .order_by(m.Audit.created_at.desc())
            .limit(100)
        ).all()
    ]
