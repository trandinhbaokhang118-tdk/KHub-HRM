"""Live action capabilities. Scope is enforced before pagination and on objects."""

from dataclasses import dataclass
import re

from fastapi import HTTPException
from sqlalchemy import false, or_, select

from . import models as m

PERMISSIONS = {
    "employees.read": ("Nhân viên", "Xem nhân viên và hồ sơ", True),
    "employees.write": ("Nhân viên", "Thêm, sửa, ngừng nhân viên", False),
    "employees.invite": ("Nhân viên", "Tạo và thu hồi mã mời", True),
    "recruitment.read": ("Tuyển dụng", "Xem tin, kênh và ứng viên", False),
    "recruitment.write": ("Tuyển dụng", "Soạn tin, kênh và xử lý ứng viên", False),
    "recruitment.hire": ("Tuyển dụng", "Nhận ứng viên thành nhân viên", False),
    "schedule.read": ("Lịch làm việc", "Xem lịch nháp và nhân sự cơ sở", False),
    "schedule.write": ("Lịch làm việc", "Tạo ca, gán và điều chỉnh nháp", False),
    "schedule.optimize": ("Lịch làm việc", "Chạy tối ưu và áp dụng nháp", False),
    "schedule.publish": ("Lịch làm việc", "Kiểm tra và công bố lịch", False),
    "registration.manage": ("Lịch làm việc", "Mở đợt và tạo QR đăng ký", False),
    "swaps.review": ("Lịch làm việc", "Duyệt yêu cầu đổi ca độc lập", False),
    "skills.write": ("Danh mục", "Thêm kỹ năng", False),
    "attendance.read": ("Chấm công", "Xem công trong phạm vi", True),
    "attendance.review": ("Chấm công", "Duyệt công độc lập", True),
    "leave.read": ("Nghỉ phép", "Xem yêu cầu nghỉ trong phạm vi", True),
    "leave.review": ("Nghỉ phép", "Duyệt nghỉ phép độc lập", True),
    "tasks.read": ("Công việc", "Xem công việc trong phạm vi", True),
    "tasks.write": ("Công việc", "Giao và hủy công việc", True),
    "tasks.review": ("Công việc", "Duyệt và trả lại công việc", True),
    "tasks.automation": ("Công việc", "Quản lý quy tắc giao việc lặp", True),
    "internal.read": ("Truyền thông", "Xem cả nội dung nháp", False),
    "internal.write": ("Truyền thông", "Soạn nội dung nội bộ", False),
    "internal.publish": ("Truyền thông", "Phát hành, lưu trữ và khôi phục", False),
    "internal.receipts": ("Truyền thông", "Xem danh sách xác nhận đọc", False),
    "reports.read": ("Báo cáo", "Xem báo cáo nhân sự toàn cơ sở", False),
    "catalog.read": ("Danh mục", "Xem danh mục phân loại", False),
    "audit.read": ("Cài đặt", "Xem nhật ký nghiệp vụ cơ sở", False),
}
DEPENDENCIES = {
    "schedule.read": {"employees.read"},
    "employees.write": {"employees.read"},
    "employees.invite": {"employees.read"},
    "recruitment.write": {"recruitment.read"},
    "recruitment.hire": {"recruitment.read"},
    "schedule.write": {"schedule.read", "employees.read", "catalog.read"},
    "schedule.optimize": {"schedule.write"},
    "schedule.publish": {"schedule.read"},
    "registration.manage": {"schedule.read"},
    "swaps.review": {"schedule.read"},
    "attendance.review": {"attendance.read"},
    "leave.review": {"leave.read"},
    "tasks.write": {"tasks.read", "employees.read"},
    "tasks.review": {"tasks.read"},
    "tasks.automation": {"tasks.write"},
    "internal.write": {"internal.read"},
    "internal.publish": {"internal.read"},
    "internal.receipts": {"internal.read"},
}
ALL = set(PERMISSIONS)
DEPARTMENT_PERMISSIONS = {code for code, info in PERMISSIONS.items() if info[2]}


def expand_permissions(values):
    result = set(values)
    if not result or not result <= ALL or len(values) != len(result):
        raise HTTPException(
            422, "Chọn các quyền hợp lệ, không trùng và không để trống."
        )
    while True:
        previous = set(result)
        for code in previous:
            result.update(DEPENDENCIES.get(code, set()))
        if result == previous:
            return sorted(result)


def role_labels(db, branch, user_ids):
    """Active role names for a directory page or the current profile."""
    if not user_ids:
        return {}
    grant, role, dept = m.BranchAccessGrant, m.BranchAccessRole, m.Department
    rows = db.execute(
        select(grant.user_id, role.name, dept.name)
        .select_from(grant)
        .join(role, role.id == grant.role_id)
        .join(m.User, m.User.id == grant.user_id)
        .outerjoin(dept, dept.id == grant.department_id)
        .where(
            grant.branch_id == branch.id,
            role.branch_id == branch.id,
            grant.user_id.in_(user_ids),
            m.User.active.is_(True),
            m.User.role == "employee",
            grant.active.is_(True),
            role.active.is_(True),
            or_(
                grant.department_id.is_(None),
                dept.active.is_(True) & (dept.organization_id == branch.organization_id),
            ),
        )
        .order_by(role.name, dept.name)
    )
    labels = {}
    for uid, name, department in rows:
        labels.setdefault(uid, []).append(f"{name} ({department})" if department else name)
    return labels


def resolve_access(db, user, branch_id):
    """None means whole-branch for that capability; a set means departments."""
    ownership = db.get(m.BranchOwnership, branch_id)
    if user.role == "owner":
        return (
            ({code: None for code in ALL}, False)
            if ownership and ownership.user_id == user.id
            else ({}, False)
        )
    if user.role != "employee" or not user.active or not ownership:
        return {}, False
    employee = db.scalar(select(m.Employee).where(m.Employee.user_id == user.id))
    home_owner = db.get(m.BranchOwnership, employee.branch_id) if employee else None
    home = db.get(m.Branch, employee.branch_id) if employee else None
    branch = db.get(m.Branch, branch_id)
    if (
        not employee
        or not employee.active
        or not home
        or not home.active
        or not home_owner
        or home_owner.user_id != ownership.user_id
        or home.organization_id != branch.organization_id
    ):
        return {}, False
    legacy = db.get(m.BranchManagement, (branch_id, user.id))
    if legacy and legacy.active:
        return {code: None for code in ALL}, True
    access = {}
    rows = db.execute(
        select(m.BranchAccessGrant, m.BranchAccessRole)
        .join(m.BranchAccessRole, m.BranchAccessRole.id == m.BranchAccessGrant.role_id)
        .where(
            m.BranchAccessGrant.branch_id == branch_id,
            m.BranchAccessGrant.user_id == user.id,
            m.BranchAccessGrant.active.is_(True),
            m.BranchAccessRole.active.is_(True),
            m.BranchAccessRole.branch_id == branch_id,
        )
    ).all()
    for grant, role in rows:
        if grant.department_id:
            dept = db.get(m.Department, grant.department_id)
            if (
                not dept
                or not dept.active
                or dept.organization_id != branch.organization_id
            ):
                continue
        effective = set(role.permissions) & ALL
        if effective:
            effective = set(expand_permissions(sorted(effective)))
        for code in effective:
            if grant.department_id and code not in DEPARTMENT_PERMISSIONS:
                continue
            if code in access and access[code] is None:
                continue
            if grant.department_id:
                access.setdefault(code, set()).add(grant.department_id)
            else:
                access[code] = None
    return access, False


@dataclass(frozen=True)
class Policy:
    permissions: tuple[str, ...] = ()
    personal: bool = False
    metadata: bool = False


def route_policy(method, path):
    p = path.removeprefix("/api/v1")
    write = method not in {"GET", "HEAD", "OPTIONS"}
    if p in {"/workplaces", "/workplaces/join", "/workplaces/company"}:
        return Policy(personal=True)
    if p.startswith("/mobile/"):
        return Policy(personal=True)
    if p == "/me/shift-requests":
        return Policy(personal=True)
    if p == "/shift-requests" or p.startswith("/shift-requests/"):
        return Policy(("__owner_only__",))
    if p.startswith("/owner-settings"):
        return Policy(("__owner_only__",))
    if p.startswith("/employee-records"):
        return Policy(("__owner_only__",))
    if p in {"/me", "/branches"} and not write:
        return Policy(metadata=True)
    if p.startswith("/auth/"):
        return (
            Policy(("__owner_only__",))
            if p.startswith("/auth/recovery-grants/")
            else Policy(personal=True)
        )
    if p == "/employees":
        return Policy(("employees.write" if write else "employees.read",))
    if re.fullmatch(r"/employees/[^/]+/account-invitation", p):
        return Policy(("employees.invite",))
    if re.fullmatch(r"/employees/[^/]+/profile-history", p):
        return Policy(("employees.read",), personal=True)
    if re.fullmatch(r"/employees/[^/]+", p):
        return Policy(("employees.write",))
    if p == "/skills":
        return Policy(("skills.write",)) if write else Policy(personal=True)
    if p == "/periods":
        return Policy(("schedule.write",)) if write else Policy(personal=True)
    if re.fullmatch(r"/periods/[^/]+", p):
        return Policy(("registration.manage",))
    if p.endswith("/registration-qr"):
        return Policy(("registration.manage",))
    if p.endswith("/registrations"):
        return Policy(("schedule.read",))
    if p.endswith("/availability"):
        return Policy(("schedule.read",), personal=not write)
    if (
        p.endswith("/availability/me")
        or p.endswith("/registrations/me")
        or p == "/me/schedule"
        or p == "/me/schedule/shared"
        or p.endswith("/swap-options")
    ):
        return Policy(personal=True)
    if (
        p.startswith("/shift-templates")
        or re.fullmatch(r"/shifts/[^/]+", p)
        or re.fullmatch(r"/periods/[^/]+/shifts", p)
    ):
        return (
            Policy(("schedule.write",))
            if write
            else Policy(("schedule.read",), personal=True)
        )
    if re.fullmatch(r"/periods/[^/]+/(extra-shifts|copy-schedule)", p):
        return Policy(("schedule.write",))
    if re.fullmatch(r"/periods/[^/]+/schedules", p):
        return Policy(("schedule.write" if write else "schedule.read",))
    if p.startswith("/schedules/"):
        capability = (
            "schedule.read"
            if p.endswith("/validate")
            else "schedule.publish"
            if p.endswith("/publish")
            else "schedule.optimize"
            if p.endswith("/optimization-jobs")
            else "schedule.write"
        )
        return Policy((capability,))
    if p == "/recommendations":
        return Policy(("schedule.write",))
    if p.startswith("/optimization-jobs/"):
        return Policy(("schedule.optimize",))
    if p in {"/swap-requests", "/swap-requests/events"}:
        return (
            Policy(("swaps.review",), personal=True)
            if not write
            else Policy(personal=True)
        )
    if p.startswith("/swap-requests/"):
        if p.endswith("/reject"):
            return Policy(("swaps.review",), personal=True)
        return (
            Policy(("swaps.review",))
            if p.endswith(("/approve", "/reject"))
            else Policy(personal=True)
        )
    if p == "/reports":
        return Policy(("reports.read",), personal=True)
    if (
        p.startswith("/notifications")
        or p == "/leave-balances/me"
        or p == "/departments"
        and not write
        or p == "/leave-types"
        and not write
    ):
        return Policy(personal=True)
    if p == "/leave-requests/batch" and method == "POST":
        return Policy(personal=True)
    if p == "/settings-snapshot":
        return Policy(metadata=True)
    if p.startswith("/attendance-device/"):
        if (
            p in {
                "/attendance-device/display",
                "/attendance-device/owner-display",
                "/attendance-device/roll-call",
                "/attendance-device/open-shifts",
            }
            or p.startswith("/attendance-device/witness")
            or p == "/attendance-device/policy"
            and write
            or p.startswith("/attendance-device/faces")
            and method == "GET"
        ):
            return Policy()  # owner-only configuration and face review images
        if p == "/attendance-device/sessions":
            return Policy(("attendance.read",), personal=True)
        return Policy(personal=True)
    if p == "/audit":
        return Policy(("audit.read",))
    if p == "/approvals":
        return Policy(
            (
                "attendance.review",
                "leave.review",
                "swaps.review",
                "tasks.review",
                "employees.write",
            )
        )
    if p.startswith("/approval-cases") and not write:
        return Policy(personal=True)
    if re.fullmatch(r"/attendance-calendar/[^/]+/image", p) and not write:
        return Policy(personal=True)
    if p == "/attendance/daily-summary" and not write:
        return Policy(("attendance.read",))
    if p in {
        "/attendance-calendar",
        "/attendance/corrections",
        "/attendance/work",
        "/leave-requests",
        "/profile-requests",
    }:
        if write:
            return Policy(personal=True)
        capability = (
            "attendance.read"
            if p.startswith("/attendance")
            else "leave.read"
            if p.startswith("/leave")
            else "employees.read"
        )
        return Policy((capability,), personal=True)
    if re.fullmatch(
        r"/(attendance/corrections|leave-requests|profile-requests)/[^/]+/[^/]+", p
    ):
        if p.endswith("/cancel"):
            return Policy(personal=True)
        capability = (
            "attendance.review"
            if p.startswith("/attendance")
            else "leave.review"
            if p.startswith("/leave")
            else "employees.write"
        )
        return Policy((capability,))
    if p == "/staff-tasks":
        return (
            Policy(("tasks.write",))
            if write
            else Policy(("tasks.read",), personal=True)
        )
    if re.fullmatch(r"/staff-tasks/[^/]+/files", p):
        return (
            Policy(("tasks.read",), personal=True)
            if not write
            else Policy(personal=True)
        )
    if p.startswith("/private-files/"):
        return Policy(personal=True)
    if p.startswith("/staff-tasks/"):
        if p.endswith(("/submit", "/progress")):
            return Policy(personal=True)
        return Policy(("tasks.write" if p.endswith("/cancel") else "tasks.review",))
    if p.startswith("/task-rules"):
        return Policy(("tasks.automation",))
    if p.startswith("/recruitment/"):
        return Policy(
            (
                "recruitment.hire"
                if p.endswith("/hire")
                else "recruitment.write"
                if write
                else "recruitment.read",
            )
        )
    if p.startswith("/internal-posts"):
        if p.endswith("/read"):
            return Policy(personal=True)
        capability = (
            "internal.receipts"
            if p.endswith("/receipts")
            else "internal.publish"
            if p.endswith(("/publish", "/archive"))
            else "internal.write"
            if write
            else "internal.read"
        )
        return Policy(
            (capability,), personal=not write and capability == "internal.read"
        )
    if p == "/catalog" and not write:
        return Policy(("catalog.read",))
    if (
        p.startswith("/contracts")
        and not write
        or p.startswith("/payroll")
        and not write
        and not p.startswith("/payroll-policies")
        or p == "/incidents"
        and not write
    ):
        return Policy(personal=True)
    if re.fullmatch(r"/payroll/deliveries/[^/]+/confirm", p):
        return Policy(personal=True)
    if re.fullmatch(r"/payroll/vouchers/[^/]+/(accept|dispute)", p) or re.fullmatch(
        r"/incidents/[^/]+/actions/[^/]+", p
    ):
        return Policy(personal=True)
    if p.startswith("/hr-reports/"):
        return Policy(("reports.read",))
    if (
        p in {"/project-knowledge/query", "/project-knowledge/stream"}
        and method == "POST"
    ):
        return Policy(personal=True)
    if p in {"/support/feedback", "/support/code"}:
        return Policy(personal=True)
    # Owner-only and future endpoints fail closed for all employee grants.
    return Policy(("__owner_only__",))


def apply_context(db, user, access, policy, method):
    accepted = [code for code in policy.permissions if code in access]
    if (
        user.role != "owner"
        and not policy.metadata
        and not accepted
        and not policy.personal
    ):
        raise HTTPException(403, "Bạn chưa được cấp quyền cho thao tác này.")
    user._can_manage_branch = (
        bool(access) if policy.metadata else bool(accepted) or user.role == "owner"
    )
    selected = {code: access[code] for code in accepted}
    if any(value is None for value in selected.values()):
        departments = None
    else:
        departments = set().union(*selected.values()) if selected else None
    db.info["access_context"] = {
        "user_id": user.id,
        "branch_id": user.branch_id,
        "access": access,
        "departments": departments,
        "include_own": policy.personal and method == "GET",
        "policy": policy,
        "method": method,
    }
    return (
        user._can_manage_branch,
        tuple(
            (code, None if access[code] is None else tuple(sorted(access[code])))
            for code in sorted(accepted)
        ),
    )


def employee_condition(db, column, permission=None, include_own=None):
    context = db.info.get("access_context")
    if not context:
        return True
    departments = context["departments"]
    if permission:
        if permission not in context["access"]:
            return false()
        departments = context["access"][permission]
    if departments is None:
        return True
    match = m.Employee.department_id.in_(departments)
    own = context["include_own"] if include_own is None else include_own
    if own:
        match = or_(match, m.Employee.user_id == context["user_id"])
    ids = select(m.Employee.id).where(
        m.Employee.branch_id == context["branch_id"], match
    )
    return column.in_(ids)


def assert_employee_visible(db, employee_id):
    if not db.scalar(
        select(m.Employee.id).where(
            m.Employee.id == employee_id, employee_condition(db, m.Employee.id)
        )
    ):
        raise HTTPException(404, "Không tìm thấy dữ liệu trong phạm vi được giao.")


def permits_employee(db, user, branch_id, code, employee):
    access, _ = resolve_access(db, user, branch_id)
    return code in access and (
        access[code] is None or employee.department_id in access[code]
    )
