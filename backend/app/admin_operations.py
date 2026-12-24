"""Platform account controls; never expose employee business records or credentials."""

from datetime import date, datetime

from fastapi import APIRouter, Depends, HTTPException, Query, Request
from pydantic import Field
from sqlalchemy import (
    Boolean,
    DateTime,
    ForeignKey,
    Integer,
    Text,
    func,
    select,
    text,
    update,
    UniqueConstraint,
    CheckConstraint,
)
from sqlalchemy.orm import Mapped, mapped_column

from . import models as m
from .config import AUTH_ORIGINS, mfa_login_required
from .db import Base, get_db
from .schemas import Schema
from .security import actor, require_live_session

router = APIRouter(prefix="/api/v1/admin", tags=["Platform administration"])


class AccountStatusChange(m.Identity, Base):
    __tablename__ = "account_status_changes"
    user_id: Mapped[str] = mapped_column(ForeignKey("users.id"), index=True)
    actor_id: Mapped[str] = mapped_column(ForeignKey("users.id"))
    active: Mapped[bool] = mapped_column(Boolean)
    version: Mapped[int] = mapped_column(Integer)
    reason: Mapped[str] = mapped_column(Text)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=m.now)
    __table_args__ = (
        UniqueConstraint("user_id", "version"),
        CheckConstraint("version >= 2 AND length(reason) BETWEEN 5 AND 300"),
    )


def platform_admin(request: Request, user=Depends(actor)):
    if user.role != "admin" or (
        mfa_login_required("admin")
        and (not user.mfa_secret or not getattr(user, "_mfa_verified", False))
    ):
        raise HTTPException(403, "Cần quyền quản trị nền tảng và xác thực MFA.")
    origin = request.headers.get("origin")
    if (
        request.method not in ("GET", "HEAD", "OPTIONS")
        and origin
        and origin not in AUTH_ORIGINS
    ):
        raise HTTPException(403, "Nguồn thao tác quản trị không được phép.")
    return user


def account_metadata(db, user):
    return {
        "id": user.id,
        "name": user.name,
        "role": user.role,
        "active": user.active,
        "version": user.admin_version,
        "branch_id": user.branch_id,
        "branch_name": db.get(m.Branch, user.branch_id).name,
    }


@router.get("/accounts/{uid}/owned-branches")
def owned_branches(uid: str, user=Depends(platform_admin), db=Depends(get_db)):
    owner = db.get(m.User, uid)
    if not owner or owner.role != "owner":
        raise HTTPException(404, "Không tìm thấy chủ cơ sở.")
    rows = db.execute(
        select(m.Branch.id, m.Branch.name, m.Branch.active)
        .join(m.BranchOwnership, m.BranchOwnership.branch_id == m.Branch.id)
        .where(m.BranchOwnership.user_id == uid, m.Branch.deleted_at.is_(None))
        .order_by(m.Branch.name, m.Branch.id)
    )
    return [dict(row._mapping) for row in rows]


@router.get("/accounts")
def accounts(
    page: int = Query(1, ge=1),
    page_size: int = Query(30, ge=10, le=100),
    role: str = Query("", pattern="^(|owner|employee|promoted)$"),
    status: str = Query("all", pattern="^(all|active|inactive)$"),
    search: str = Query("", max_length=120),
    branch_id: str | None = Query(None, max_length=100),
    user=Depends(platform_admin),
    db=Depends(get_db),
):
    stmt = select(m.User)
    if role == "promoted":
        stmt = stmt.where(m.User.role == "admin", m.User.previous_role.is_not(None))
    else:
        stmt = stmt.where(m.User.role.in_(("owner", "employee")))
    if branch_id:
        stmt = stmt.where(
            m.User.branch_id == branch_id
            if role != "owner"
            else m.User.id.in_(
                select(m.BranchOwnership.user_id).where(
                    m.BranchOwnership.branch_id == branch_id
                )
            )
        )
    if role and role != "promoted":
        stmt = stmt.where(m.User.role == role)
    if status != "all":
        stmt = stmt.where(m.User.active == (status == "active"))
    if search:
        escaped = search.replace("\\", "\\\\").replace("%", "\\%").replace("_", "\\_")
        stmt = stmt.where(m.User.name.ilike("%" + escaped + "%", escape="\\"))
    total = db.scalar(select(func.count()).select_from(stmt.subquery()))
    rows = db.scalars(
        stmt.order_by(m.User.name, m.User.id)
        .offset((page - 1) * page_size)
        .limit(page_size)
    )
    return {
        "items": [
            {**account_metadata(db, row), "previous_role": row.previous_role}
            if role == "promoted"
            else account_metadata(db, row)
            for row in rows
        ],
        "total": total,
        "page": page,
        "page_size": page_size,
    }


class AccountStatus(Schema):
    active: bool = Field(strict=True)
    version: int = Field(strict=True, ge=1)
    reason: str = Field(min_length=5, max_length=300)


@router.get("/capabilities")
def capabilities(user=Depends(platform_admin)):
    return {
        "role": "admin",
        "mfa_required": mfa_login_required("admin"),
        "resources": [
            {
                "id": "accounts",
                "label": "Tài khoản chủ / nhân viên",
                "read": True,
                "create": True,
                "update": True,
                "delete": False,
                "rule": "Tạo/sửa tài khoản nhân viên; khóa hoặc xóa quyền truy cập giữ lịch sử. Nâng quyền riêng tại Vai trò & quyền hạn. Lý do + phiên bản.",
            },
            {
                "id": "organizations",
                "label": "Doanh nghiệp",
                "read": True,
                "create": True,
                "update": False,
                "delete": False,
                "rule": "Cấp doanh nghiệp và mã kích hoạt; không sửa nghiệp vụ của chủ.",
            },
            {
                "id": "branches",
                "label": "Cơ sở",
                "read": True,
                "create": True,
                "update": True,
                "delete": False,
                "rule": "Thêm/sửa danh mục, ngừng hoạt động và cấp/thu hồi quyền nghiệp vụ theo cơ sở; lý do + phiên bản, không xóa lịch sử.",
            },
            {
                "id": "homepage",
                "label": "Giao diện trang chủ",
                "read": True,
                "create": False,
                "update": True,
                "delete": False,
                "rule": "Văn bản, bố cục và kiểu hiển thị theo whitelist; không nhận mã thực thi.",
            },
            {
                "id": "audit",
                "label": "Lịch sử quản trị",
                "read": True,
                "create": False,
                "update": False,
                "delete": False,
                "rule": "Hệ thống tự ghi; trigger database chặn sửa hoặc xóa.",
            },
            {
                "id": "platform_revenue",
                "label": "Sổ thu phí dịch vụ KHub",
                "read": True,
                "create": True,
                "update": False,
                "delete": False,
                "rule": "Xác nhận mật khẩu/lý do; chứng từ bất biến, điều chỉnh bằng bút toán đảo duy nhất.",
            },
            {
                "id": "backups",
                "label": "Sao lưu mã hóa local",
                "read": True,
                "create": True,
                "update": False,
                "delete": False,
                "rule": "Xác nhận mật khẩu/lý do; tài khoản database chỉ đọc, không tải archive hoặc khôi phục đè database.",
            },
            {
                "id": "private_business",
                "label": "Lương / sinh trắc / hợp đồng cơ sở",
                "read": False,
                "create": False,
                "update": False,
                "delete": False,
                "rule": "Quyền nền tảng không mở quyền đọc dữ liệu nghiệp vụ riêng.",
            },
        ],
    }


@router.get("/accounts/{uid}/history")
def account_history(
    uid: str,
    page: int = Query(1, ge=1),
    user=Depends(platform_admin),
    db=Depends(get_db),
):
    target = db.get(m.User, uid)
    if not target or target.role not in ("owner", "employee"):
        raise HTTPException(404, "Không tìm thấy tài khoản.")
    stmt = select(AccountStatusChange).where(AccountStatusChange.user_id == uid)
    total = db.scalar(select(func.count()).select_from(stmt.subquery()))
    rows = db.scalars(
        stmt.order_by(AccountStatusChange.version.desc())
        .offset((page - 1) * 30)
        .limit(30)
    )
    return {
        "items": [
            {
                "id": row.id,
                "active": row.active,
                "reason": row.reason,
                "version": row.version,
                "actor_name": db.get(m.User, row.actor_id).name,
                "created_at": row.created_at,
            }
            for row in rows
        ],
        "total": total,
        "page": page,
        "page_size": 30,
    }


@router.patch("/accounts/{uid}/status")
def account_status(
    uid: str, data: AccountStatus, user=Depends(platform_admin), db=Depends(get_db)
):
    # A deterministic lock order prevents two simultaneous operators deadlocking.
    locked = {
        row.id: row
        for row in db.scalars(
            select(m.User)
            .where(m.User.id.in_((user.id, uid)))
            .order_by(m.User.id)
            .with_for_update()
            .execution_options(populate_existing=True)
        )
    }
    operator = locked.get(user.id)
    if (
        not operator
        or not operator.active
        or operator.role != "admin"
        or (mfa_login_required("admin") and not operator.mfa_secret)
    ):
        raise HTTPException(403, "Quyền quản trị đã thay đổi.")
    require_live_session(db, user)
    target = locked.get(uid)
    if not target:
        raise HTTPException(404, "Không tìm thấy tài khoản.")
    if uid == user.id or target.role not in ("owner", "employee"):
        raise HTTPException(403, "Không thể thay đổi trạng thái quản trị viên tại đây.")
    if target.admin_version != data.version:
        raise HTTPException(
            409, "Tài khoản đã thay đổi. Hãy tải lại trước khi tiếp tục."
        )
    if target.active == data.active:
        raise HTTPException(409, "Tài khoản đã ở trạng thái được yêu cầu.")
    if (
        data.active
        and target.role == "owner"
        and db.scalar(
            select(m.OwnerActivation.id).where(
                m.OwnerActivation.user_id == uid,
                m.OwnerActivation.consumed_at.is_(None),
            )
        )
    ):
        raise HTTPException(
            409, "Chủ cơ sở cần hoàn tất kích hoạt tài khoản trước khi mở khóa."
        )
    target.active = data.active
    target.admin_version += 1
    db.execute(
        update(m.AuthSession).where(m.AuthSession.user_id == uid).values(revoked=True)
    )
    db.add(
        AccountStatusChange(
            user_id=uid,
            actor_id=user.id,
            active=data.active,
            version=target.admin_version,
            reason=data.reason,
        )
    )
    db.add(
        m.Audit(
            branch_id=target.branch_id,
            actor_id=user.id,
            action="account.unlock" if data.active else "account.lock",
            resource_id=uid,
        )
    )
    db.flush()
    return account_metadata(db, target)


@router.get("/clock-displays")
def clock_displays(user=Depends(platform_admin), db=Depends(get_db)):
    # Metadata only. Never return clock codes, device identifiers or cookies.
    enabled = (
        select(m.AttendancePolicy.config)
        .where(m.AttendancePolicy.branch_id == m.Branch.id)
        .order_by(m.AttendancePolicy.version.desc())
        .limit(1)
        .scalar_subquery()
    )
    rows = db.execute(
        select(m.Branch.id, m.Branch.name, m.Branch.active, m.Branch.clock_display_until, enabled)
        .where(m.Branch.deleted_at.is_(None))
        .order_by(m.Branch.name, m.Branch.id)
    )
    now = m.now()
    return [
        {"id": bid, "name": name, "until": until,
         "status": "off" if not active or not policy_active or not policy_active.get("active") else
         "location" if policy_active.get("location_only") else
         "active" if until and until > now else "unpaired"}
        for bid, name, active, until, policy_active in rows
    ]


@router.get("/overview")
def overview(user=Depends(platform_admin), db=Depends(get_db)):
    rows = db.execute(
        select(m.User.role, m.User.active, func.count()).group_by(
            m.User.role, m.User.active
        )
    ).all()
    groups = []
    for role in ("admin", "owner", "employee"):
        active = sum(count for r, enabled, count in rows if r == role and enabled)
        inactive = sum(count for r, enabled, count in rows if r == role and not enabled)
        groups.append(
            {
                "role": role,
                "total": active + inactive,
                "active": active,
                "inactive": inactive,
            }
        )
    return {
        "accounts": groups,
        "totals": {
            "accounts": sum(g["total"] for g in groups),
            "organizations": db.scalar(
                select(func.count()).select_from(m.Organization)
            ),
            "branches": db.scalar(
                select(func.count()).select_from(m.Branch).where(m.Branch.deleted_at.is_(None))
            ),
        },
        "generated_at": m.now(),
    }


@router.get("/operations")
def operations(user=Depends(platform_admin), db=Depends(get_db)):
    db.execute(text("SELECT 1"))
    revision = db.scalar(text("SELECT version_num FROM alembic_version"))
    from .admin_backup import BackupJob

    latest = db.scalar(
        select(BackupJob)
        .where(BackupJob.status == "succeeded")
        .order_by(BackupJob.finished_at.desc())
        .limit(1)
    )
    return {
        "database": {"status": "ok", "schema_version": revision},
        "backup": {
            "status": "archive_checked" if latest else "unverified",
            "last_verified_at": None,
            **(
                {
                    "last_archive_at": latest.finished_at,
                    "archive_checked": latest.archive_checked,
                    "restore_verified": False,
                }
                if latest
                else {}
            ),
        },
        "generated_at": m.now(),
    }


@router.get("/branch-operations/{branch_id}")
def branch_operations(branch_id: str, user=Depends(platform_admin), db=Depends(get_db)):
    """Return operational aggregates for one explicitly selected branch."""
    branch = db.get(m.Branch, branch_id)
    if not branch or branch.deleted_at is not None:
        raise HTTPException(404, "Không tìm thấy cơ sở.")

    def counts(model, column):
        statement = (
            select(column, func.count())
            .where(model.branch_id == branch_id)
            .group_by(column)
        )
        return dict(db.execute(statement).all())

    return {
        "staff": {
            "active" if active else "inactive": count
            for active, count in counts(m.Employee, m.Employee.active).items()
        },
        "recruitment": counts(m.RecruitmentPost, m.RecruitmentPost.status),
        "employment": dict(
            db.execute(
                select(m.Employee.employment_status, func.count())
                .where(m.Employee.branch_id == branch_id, m.Employee.active.is_(True))
                .group_by(m.Employee.employment_status)
            ).all()
        ),
        "departments": dict(
            db.execute(
                select(
                    func.coalesce(m.Department.name, "Chưa phân bộ phận").label(
                        "department_name"
                    ),
                    func.count(),
                )
                .select_from(m.Employee)
                .outerjoin(
                    m.Department,
                    (m.Department.id == m.Employee.department_id)
                    & (m.Department.organization_id == branch.organization_id),
                )
                .where(m.Employee.branch_id == branch_id, m.Employee.active.is_(True))
                .group_by("department_name")
            ).all()
        ),
        "schedule": {
            "open" if opened else "closed": count
            for opened, count in counts(m.Period, m.Period.registration_open).items()
        },
        "tasks": counts(m.StaffTask, m.StaffTask.status),
    }


@router.get("/attention")
def attention(
    contracts_only: bool = False, user=Depends(platform_admin), db=Depends(get_db)
):
    """Branch-level counts for the operations dashboard."""
    from datetime import timedelta, timezone

    now = m.now()
    hcm = timezone(timedelta(hours=7))
    today = now.astimezone(hcm).replace(hour=0, minute=0, second=0, microsecond=0)
    week_end = today + timedelta(days=7)
    contract_end = today + timedelta(days=30)
    branch_query = select(m.Branch.id, m.Branch.name, m.Organization.name).outerjoin(
        m.Organization, m.Organization.id == m.Branch.organization_id
    )
    branch_query = branch_query.where(m.Branch.deleted_at.is_(None))
    if not contracts_only:
        branch_query = branch_query.where(m.Branch.active.is_(True))
    branches = db.execute(branch_query).all()
    rows = {
        bid: {
            "id": bid,
            "name": name,
            "organization": org,
            "shortages": 0,
            "approvals": 0,
            "contracts": 0,
        }
        for bid, name, org in branches
    }
    if rows:
        contract, revision = m.EmploymentContract, m.ContractRevision
        for bid, count in db.execute(
            select(contract.branch_id, func.count())
            .join(
                revision,
                (revision.contract_id == contract.id)
                & (revision.revision == contract.active_revision),
            )
            .where(
                contract.branch_id.in_(rows),
                contract.kind == "main",
                contract.ended.is_(False),
                revision.end_at >= now,
                revision.end_at < contract_end,
            )
            .group_by(contract.branch_id)
        ):
            rows[bid]["contracts"] = count
        if contracts_only:
            return {"branches": list(rows.values())}
        for bid, count in db.execute(
            select(m.ApprovalCase.branch_id, func.count())
            .where(
                m.ApprovalCase.branch_id.in_(rows), m.ApprovalCase.status == "pending"
            )
            .group_by(m.ApprovalCase.branch_id)
        ):
            rows[bid]["approvals"] = count
        allocated = {
            (sid, rid): count
            for sid, rid, count in db.execute(
                select(
                    m.Assignment.schedule_id, m.Assignment.requirement_id, func.count()
                )
                .join(
                    m.ActiveAssignment,
                    m.ActiveAssignment.assignment_id == m.Assignment.id,
                )
                .where(
                    m.ActiveAssignment.branch_id.in_(rows),
                    m.ActiveAssignment.end_at > now,
                    m.ActiveAssignment.start_at < week_end,
                )
                .group_by(m.Assignment.schedule_id, m.Assignment.requirement_id)
            ).all()
        }
        schedules = db.execute(
            select(m.Period.branch_id, m.Schedule.id, m.Schedule.publication_snapshot)
            .join(m.Schedule, m.Schedule.period_id == m.Period.id)
            .where(
                m.Period.branch_id.in_(rows),
                m.Schedule.state == "published",
                m.Period.end_at > now,
                m.Period.start_at < week_end,
            )
        )
        for bid, sid, snapshot in schedules:
            for shift in (snapshot or {}).get("shifts", []):
                if (
                    datetime.fromisoformat(shift["end_at"]) <= now
                    or datetime.fromisoformat(shift["start_at"]) >= week_end
                ):
                    continue
                if any(
                    req["headcount"] > allocated.get((sid, req["id"]), 0)
                    for req in shift["requirements"]
                ):
                    rows[bid]["shortages"] += 1
    return {"branches": list(rows.values())}


@router.get("/clock-summary")
def clock_summary(day: date, user=Depends(platform_admin), db=Depends(get_db)):
    from .attendance_rollcall import roll_call

    return roll_call(db, day)
