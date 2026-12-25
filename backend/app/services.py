from datetime import timedelta
from sqlalchemy import select, delete, func
from fastapi import HTTPException
from .models import (
    Branch,
    User,
    Employee,
    Department,
    EmployeeSkill,
    Period,
    Availability,
    Shift,
    Requirement,
    Schedule,
    Assignment,
    ActiveAssignment,
    Audit,
    Notification,
    Registration,
    Swap,
    now,
)
from .domain import validate


def scoped(db, model, resource_id, branch_id):
    obj = db.get(model, resource_id)
    if not obj:
        raise HTTPException(404, "Không tìm thấy dữ liệu.")
    if hasattr(obj, "branch_id"):
        scope = obj.branch_id
    elif isinstance(obj, (Shift, Schedule)):
        scope = db.get(Period, obj.period_id).branch_id
    elif isinstance(obj, Requirement):
        scope = db.get(Period, db.get(Shift, obj.shift_id).period_id).branch_id
    elif isinstance(obj, Assignment):
        scope = db.get(Period, db.get(Schedule, obj.schedule_id).period_id).branch_id
    else:
        raise RuntimeError("Scoped model not implemented")
    if scope != branch_id:
        raise HTTPException(404, "Không tìm thấy dữ liệu.")
    from .authorization import assert_employee_visible

    if isinstance(obj, Employee):
        assert_employee_visible(db, obj.id)
    elif hasattr(obj, "employee_id") and obj.employee_id:
        assert_employee_visible(db, obj.employee_id)
    return obj


def lock_branch(db, user):
    selected = user.branch_id
    request_role = user.role
    from .security import is_manager

    request_manage = is_manager(user)
    branch = db.scalar(
        select(Branch).where(Branch.id == user.branch_id).with_for_update()
    )
    db.expire_all()
    db.refresh(branch)
    db.refresh(user, with_for_update=True)
    if not user.active:
        raise HTTPException(401, "Tài khoản đã bị khóa.")
    if user.role == "employee":
        from .workplaces import linked
        if linked(db, user) and not db.scalar(select(Employee.id).where(
            Employee.user_id == user.id, Employee.active.is_(True)
        )):
            raise HTTPException(403, "Hồ sơ tại nơi làm việc này đã ngừng hoạt động.")
    if user.role != request_role:
        raise HTTPException(
            403, "Quyền tài khoản đã thay đổi. Hãy tải lại trước khi thao tác."
        )
    from .security import require_live_session

    require_live_session(db, user)
    from sqlalchemy.orm.attributes import set_committed_value

    from .authorization import resolve_access, apply_context

    access, _ = resolve_access(db, user, selected)
    membership = bool(access)
    home_branch = user.branch_id
    set_committed_value(user, "branch_id", selected)
    context = db.info.get("access_context")
    if context:
        snapshot = apply_context(db, user, access, context["policy"], context["method"])
        if snapshot != getattr(user, "_access_snapshot", snapshot):
            raise HTTPException(
                403, "Quyền hoặc phạm vi đã thay đổi; tải lại trước khi thao tác."
            )
    else:
        user._can_manage_branch = membership
    if not branch.active or request_manage != is_manager(user):
        raise HTTPException(403, "Quyền truy cập cơ sở đã bị thu hồi.")
    if user.role == "owner" and not user._can_manage_branch:
        raise HTTPException(403, "Quyền truy cập cơ sở đã bị thu hồi.")
    if user.role == "employee" and home_branch != selected and not membership:
        raise HTTPException(403, "Sai phạm vi nhân viên.")
    set_committed_value(user, "branch_id", selected)
    return branch


def expected(actual, version):
    if actual != version:
        raise HTTPException(409, "Dữ liệu đã thay đổi. Hãy tải lại trước khi lưu.")


def audit(db, user, action, resource_id):
    db.add(
        Audit(
            branch_id=user.branch_id,
            actor_id=user.id,
            action=action,
            resource_id=resource_id,
        )
    )


def notify(db, employee_id, message):
    emp = db.get(Employee, employee_id)
    if emp and emp.user_id:
        db.add(Notification(user_id=emp.user_id, message=message))


def assignment_dict(item):
    return {
        "id": item.id,
        "employee_id": item.employee_id,
        "shift_id": item.shift_id,
        "requirement_id": item.requirement_id,
        "locked": item.locked,
    }


def employee_dict(db, emp):
    account = db.get(User, emp.user_id) if emp.user_id else None
    skills = db.scalars(
        select(EmployeeSkill).where(EmployeeSkill.employee_id == emp.id)
    ).all()
    return {
        "email": (emp.profile_data or {}).get("email", ""),
        "phone": (emp.profile_data or {}).get("phone", ""),
        "branch_id": emp.branch_id,
        "branch_name": db.get(Branch, emp.branch_id).name,
        "department_name": db.get(Department, emp.department_id).name
        if emp.department_id
        else "",
        "id": emp.id,
        "code": emp.code,
        "name": emp.name,
        "position": emp.position,
        "position_id": emp.position_id,
        "level_id": emp.level_id,
        "area_id": emp.area_id,
        "active": emp.active,
        "weekly_minutes": emp.weekly_minutes,
        "target_minutes": emp.target_minutes,
        "version": emp.version,
        "has_account": bool(emp.user_id),
        "account_id": emp.user_id,
        "account_role": account.role if account else None,
        "department_id": emp.department_id,
        "employment_status": emp.employment_status,
        "skills": [{"skill_id": s.skill_id, "level": s.level} for s in skills],
    }


def shift_dict(db, shift):
    reqs = db.scalars(
        select(Requirement)
        .where(Requirement.shift_id == shift.id)
        .order_by(Requirement.id)
    ).all()
    return {
        "id": shift.id,
        "period_id": shift.period_id,
        "is_extra": shift.is_extra,
        **({"settings": shift.settings} if shift.settings else {}),
        "label": shift.label,
        "start_at": shift.start_at.isoformat(),
        "end_at": shift.end_at.isoformat(),
        "version": shift.version,
        "requirements": [
            {
                "id": r.id,
                "label": r.label,
                "headcount": r.headcount,
                "skills": r.skills,
                **({"position_id": r.position_id} if r.position_id else {}),
            }
            for r in reqs
        ],
    }


def shared_accounts(db, branch_id):
    # Map each login to its local employee, never export another branch's IDs.
    return dict(db.execute(
        select(func.coalesce(User.account_id, User.id), Employee.id)
        .join(Employee, Employee.user_id == User.id)
        .where(Employee.branch_id == branch_id, Employee.active.is_(True))
    ).all())


def outside_shifts(db, period, branch_id):
    local = shared_accounts(db, branch_id)
    if not local:
        return []
    identity = func.coalesce(User.account_id, User.id)
    rows = db.execute(
        select(identity, ActiveAssignment.start_at, ActiveAssignment.end_at)
        .select_from(ActiveAssignment)
        .join(Employee, Employee.id == ActiveAssignment.employee_id)
        .join(User, User.id == Employee.user_id)
        .where(
            identity.in_(local.keys()), ActiveAssignment.branch_id != branch_id,
            ActiveAssignment.end_at > period.start_at - timedelta(days=8),
            ActiveAssignment.start_at < period.end_at + timedelta(days=8),
        )
    )
    return [dict(employee_id=local[uid], start_at=start.isoformat(), end_at=end.isoformat())
            for uid, start, end in rows]


def snapshot(db, period, branch, schedule=None):
    employees = db.scalars(
        select(Employee).where(Employee.branch_id == branch.id).order_by(Employee.id)
    ).all()
    emp_ids = [e.id for e in employees]
    levels = db.scalars(
        select(EmployeeSkill).where(EmployeeSkill.employee_id.in_(emp_ids))
    ).all()
    intervals = db.scalars(
        select(Availability).where(Availability.employee_id.in_(emp_ids))
    ).all()
    shifts = db.scalars(
        select(Shift)
        .where(Shift.period_id == period.id)
        .order_by(Shift.start_at, Shift.id)
    ).all()
    base = db.scalars(
        select(ActiveAssignment).where(
            ActiveAssignment.branch_id == branch.id,
            ActiveAssignment.period_id != period.id,
            ActiveAssignment.end_at > period.start_at - timedelta(days=8),
            ActiveAssignment.start_at < period.end_at + timedelta(days=8),
        )
    ).all()
    regs = db.scalars(
        select(Registration).where(Registration.shift_id.in_([s.id for s in shifts]))
    ).all()
    from .models import LeaveRequest

    leaves = db.scalars(
        select(LeaveRequest).where(
            LeaveRequest.employee_id.in_(emp_ids),
            LeaveRequest.status == "approved",
            LeaveRequest.start_at < period.end_at,
            LeaveRequest.end_at > period.start_at,
        )
    ).all()
    frozen_shifts = (
        (schedule.publication_snapshot or {}).get("shifts")
        if schedule is not None and schedule.state != "draft"
        else None
    )
    shift_data = (
        frozen_shifts
        if frozen_shifts is not None
        else [shift_dict(db, s) for s in shifts]
    )
    if schedule is not None and frozen_shifts is None:
        for shift in shift_data:
            for req in shift["requirements"]:
                req["headcount"] = schedule.staffing_overrides.get(
                    req["id"], req["headcount"]
                )
    return {
        "branch_id": branch.id,
        "period_id": period.id,
        "period_start_at": period.start_at.isoformat(),
        "period_end_at": period.end_at.isoformat(),
        "input_revision": branch.revision,
        "rest_minutes": branch.rest_minutes,
        "daily_minutes": branch.daily_minutes,
        "employees": [
            {
                "id": e.id,
                "active": e.active,
                "position_id": e.position_id,
                "weekly_minutes": e.weekly_minutes,
                "target_minutes": e.target_minutes,
                "skills": {
                    s.skill_id: s.level for s in levels if s.employee_id == e.id
                },
                "availability": [
                    {"start_at": a.start_at.isoformat(), "end_at": a.end_at.isoformat()}
                    for a in intervals
                    if a.employee_id == e.id
                ],
                "preferences": [r.shift_id for r in regs if r.employee_id == e.id],
                "leave": [
                    {
                        "start_at": leave.start_at.isoformat(),
                        "end_at": leave.end_at.isoformat(),
                    }
                    for leave in leaves
                    if leave.employee_id == e.id
                ],
            }
            for e in employees
        ],
        "shifts": shift_data,
        "base": [
            {
                "employee_id": a.employee_id,
                "start_at": a.start_at.isoformat(),
                "end_at": a.end_at.isoformat(),
            }
            for a in base
        ] + outside_shifts(db, period, branch.id),
    }


def schedule_assignments(db, schedule):
    return [
        assignment_dict(a)
        for a in db.scalars(
            select(Assignment).where(Assignment.schedule_id == schedule.id)
        ).all()
    ]


def check_rules(db, schedule, branch, publication=False, items=None):
    period = db.get(Period, schedule.period_id)
    result = validate(
        snapshot(db, period, branch, schedule),
        items if items is not None else schedule_assignments(db, schedule),
    )
    # Coverage stays visible, but only a completely unassigned draft is empty.
    if publication and not result["assigned"]:
        result["valid"] = False
        result["violations"].insert(
            0,
            {"rule": "empty", "message": "Cần phân công ít nhất một nhân viên vào ca trước khi công bố."},
        )
    return result


def demand_valid(result):
    if not result["valid"]:
        raise HTTPException(
            422,
            {
                "message": result["violations"][0]["message"],
                "violations": result["violations"],
                "shortage": result["shortage"],
            },
        )


def preserve_published(db, branch):
    db.flush()
    for schedule in db.scalars(
        select(Schedule)
        .join(Period)
        .where(
            Period.branch_id == branch.id,
            Schedule.state == "published",
            Period.end_at > now(),
        )
    ).all():
        demand_valid(check_rules(db, schedule, branch, publication=True))


def draft(db, period, branch, copy=None):
    from .owner_settings import schedule_window

    schedule_window(db, branch.id, period.start_at)
    revision = (
        db.scalar(
            select(func.max(Schedule.revision)).where(Schedule.period_id == period.id)
        )
        or 0
    ) + 1
    new = Schedule(
        period_id=period.id,
        revision=revision,
        input_revision=branch.revision,
        staffing_overrides=dict(copy.staffing_overrides) if copy else {},
    )
    db.add(new)
    db.flush()
    if copy:
        for item in db.scalars(
            select(Assignment).where(Assignment.schedule_id == copy.id)
        ).all():
            db.add(
                Assignment(
                    schedule_id=new.id,
                    employee_id=item.employee_id,
                    shift_id=item.shift_id,
                    requirement_id=item.requirement_id,
                    locked=item.locked,
                )
            )
        db.flush()
    return new


def publish(db, schedule, branch, user):
    # Sunday cutoff controls editing, not publication of an existing draft.
    if schedule.state != "draft":
        raise HTTPException(409, "Chỉ công bố được bản nháp.")
    # Serialize publications in different branches for the same identities.
    identities = shared_accounts(db, branch.id)
    if identities:
        db.scalars(select(User.id).where(User.id.in_(identities.keys()))
                   .order_by(User.id).with_for_update()).all()
    demand_valid(check_rules(db, schedule, branch, publication=True))
    schedule.publication_snapshot = snapshot(
        db, db.get(Period, schedule.period_id), branch, schedule
    )
    for old in db.scalars(
        select(Schedule).where(
            Schedule.period_id == schedule.period_id, Schedule.state == "published"
        )
    ).all():
        old.state = "superseded"
        old_ids = list(
            db.scalars(
                select(Assignment.id).where(Assignment.schedule_id == old.id)
            ).all()
        )
        for swap in db.scalars(
            select(Swap).where(
                Swap.status.in_(["awaiting_recipient", "awaiting_manager"]),
                (Swap.source_id.in_(old_ids) | Swap.target_id.in_(old_ids)),
            )
        ).all():
            swap.status = "expired"
            swap.version += 1
    db.execute(
        delete(ActiveAssignment).where(ActiveAssignment.period_id == schedule.period_id)
    )
    db.flush()
    for item in db.scalars(
        select(Assignment).where(Assignment.schedule_id == schedule.id)
    ).all():
        shift = db.get(Shift, item.shift_id)
        db.add(
            ActiveAssignment(
                assignment_id=item.id,
                employee_id=item.employee_id,
                period_id=schedule.period_id,
                branch_id=branch.id,
                start_at=shift.start_at,
                end_at=shift.end_at,
            )
        )
    # A publication is one event per account, even for a week with many shifts.
    recipients = db.scalars(
        select(Employee.user_id)
        .join(Assignment, Assignment.employee_id == Employee.id)
        .where(
            Assignment.schedule_id == schedule.id,
            Employee.branch_id == branch.id,
            Employee.user_id.is_not(None),
        )
        .distinct()
    )
    for user_id in recipients:
        db.add(
            Notification(
                user_id=user_id,
                message=f"Lịch làm việc phiên bản {schedule.revision} đã được công bố.",
                event_key=f"schedule-published:{schedule.id}:{user_id}",
            )
        )
    schedule.state = "published"
    schedule.version += 1
    branch.revision += 1
    audit(db, user, "schedule.publish", schedule.id)
    db.flush()
