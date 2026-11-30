"""Steps gate existing domain decisions; only domain finalisation writes work/schedules."""

from copy import deepcopy
from typing import Literal
from fastapi import APIRouter, Depends, HTTPException, Query
from fastapi.encoders import jsonable_encoder
from pydantic import Field, model_validator
from sqlalchemy import select, func, and_, or_, exists
from . import models as m, services as svc
from .authorization import resolve_access, permits_employee, employee_condition
from .db import get_db
from .schemas import Schema
from .security import actor, owner

router = APIRouter(prefix="/api/v1")
Kind = Literal["leave", "attendance", "profile", "task", "swap"]
CAPS = {
    "leave": "leave.review",
    "attendance": "attendance.review",
    "profile": "employees.write",
    "task": "tasks.review",
    "swap": "swaps.review",
}
MODELS = {
    "leave": m.LeaveRequest,
    "attendance": m.WorkCorrection,
    "profile": m.ProfileRequest,
    "task": m.StaffTask,
    "swap": m.Swap,
}
PATHS = {
    "leave": "/leave",
    "attendance": "/attendance",
    "profile": "/profiles",
    "task": "/tasks",
    "swap": "/swaps",
}


class Step(Schema):
    name: str = Field(min_length=2, max_length=80)
    reviewers: list[str] = Field(min_length=1, max_length=10)


class DefinitionInput(Schema):
    expected_version: int = Field(ge=0)
    active: bool = True
    steps: list[Step] = Field(max_length=5)
    reason: str = Field(min_length=5, max_length=500)

    @model_validator(mode="after")
    def distinct_reviewers(self):
        ids = [uid for step in self.steps for uid in step.reviewers]
        if (self.active and not self.steps) or len(ids) != len(set(ids)):
            raise ValueError("Cần1–5bước và người duyệt không lặp giữa các bước.")
        return self


class RerouteInput(Schema):
    version: int = Field(ge=1)
    steps: list[Step] = Field(min_length=1, max_length=5)
    reason: str = Field(min_length=5, max_length=500)


def latest_definition(db, bid, kind):
    return db.scalar(
        select(m.ApprovalDefinition)
        .where(m.ApprovalDefinition.branch_id == bid, m.ApprovalDefinition.kind == kind)
        .order_by(m.ApprovalDefinition.version.desc())
        .limit(1)
    )


def permitted(db, user, bid, kind, employees=()):
    if (
        not user
        or not user.active
        or CAPS[kind] not in resolve_access(db, user, bid)[0]
    ):
        return False
    return all(
        permits_employee(db, user, bid, CAPS[kind], employee) for employee in employees
    )


def checked_steps(db, bid, kind, steps, employees=(), blocked=()):
    result = deepcopy(steps)
    seen = set()
    for step in result:
        if not step["reviewers"]:
            raise HTTPException(422, "Mỗi bước cần người duyệt.")
        for uid in step["reviewers"]:
            if uid in seen or uid in blocked:
                raise HTTPException(
                    422, "Không tự duyệt hoặc dùng lại người duyệt ở nhiều bước."
                )
            seen.add(uid)
            if not permitted(db, db.get(m.User, uid), bid, kind, employees):
                raise HTTPException(
                    422,
                    f"Người duyệt bước {step['name']} chưa có quyền/phạm vi hiện tại.",
                )
    return result


def case_employees(db, case):
    first = db.get(m.Employee, case.employee_id)
    if case.kind == "swap":
        swap = db.get(m.Swap, case.object_id)
        return [first, db.get(m.Employee, swap.recipient_id)]
    return [first]


def event(db, user, case, action, reason):
    snapshot = {
        key: getattr(case, key)
        for key in (
            "steps",
            "current_step",
            "current_reviewers",
            "status",
            "object_version",
        )
    }
    db.add(
        m.ApprovalCaseEvent(
            case_id=case.id,
            version=case.version,
            actor_id=user.id,
            action=action,
            reason=reason[:500],
            snapshot=jsonable_encoder(snapshot),
        )
    )
    svc.audit(db, user, "workflow." + action, case.id)
    db.flush()


def start_case(db, user, item, kind):
    definition = latest_definition(db, item.branch_id, kind)
    if not definition or not definition.active:
        return None
    emp_ids = (
        [item.requester_id, item.recipient_id] if kind == "swap" else [item.employee_id]
    )
    employees = [db.get(m.Employee, eid) for eid in emp_ids]
    blocked = [employee.user_id for employee in employees if employee.user_id]
    steps = deepcopy(definition.steps)
    # Remove involved users from alternatives; do not silently skip an empty step.
    for step in steps:
        step["reviewers"] = [
            uid
            for uid in step["reviewers"]
            if uid not in blocked
            and permitted(db, db.get(m.User, uid), item.branch_id, kind, employees)
        ]
        if not step["reviewers"]:
            raise HTTPException(
                409,
                f"Bước {step['name']} không có người duyệt độc lập còn quyền; liên hệ chủ cơ sở sửa quy trình rồi gửi lại.",
            )
    steps = checked_steps(db, item.branch_id, kind, steps, employees, blocked)
    cycle = (
        db.scalar(
            select(func.max(m.ApprovalCase.cycle)).where(
                m.ApprovalCase.kind == kind, m.ApprovalCase.object_id == item.id
            )
        )
        or 0
    ) + 1
    case = m.ApprovalCase(
        branch_id=item.branch_id,
        definition_id=definition.id,
        kind=kind,
        object_id=item.id,
        employee_id=emp_ids[0],
        cycle=cycle,
        object_version=item.version,
        steps=steps,
        blocked_users=blocked,
        current_reviewers=steps[0]["reviewers"],
    )
    db.add(case)
    db.flush()
    event(db, user, case, "create", "Chụp quy trình khi gửi yêu cầu")
    return case


def pending_case(db, kind, oid):
    return db.scalar(
        select(m.ApprovalCase)
        .where(
            m.ApprovalCase.kind == kind,
            m.ApprovalCase.object_id == oid,
            m.ApprovalCase.status == "pending",
        )
        .with_for_update()
    )


def gate_decision(db, user, item, kind, action, reason="Quyết định theo bước duyệt"):
    case = pending_case(db, kind, item.id)
    if not case:
        return True
    svc.expected(item.version, case.object_version)
    if action != "cancel":
        if (
            user.id in case.blocked_users
            or user.id not in case.current_reviewers
            or not permitted(db, user, item.branch_id, kind, case_employees(db, case))
        ):
            raise HTTPException(
                403,
                "Chỉ người độc lập được chỉ định ở bước hiện tại và còn quyền mới quyết định.",
            )
    case.version += 1
    case.object_version = item.version + 1
    if action == "approve":
        case.current_step += 1
        if case.current_step < len(case.steps):
            case.current_reviewers = case.steps[case.current_step]["reviewers"]
            item.version += 1
            event(db, user, case, "approve", reason)
            svc.notify(
                db,
                case.employee_id,
                f"Đã duyệt bước{case.current_step}/{len(case.steps)}; chưa hoàn tất phê duyệt.",
            )
            return False
        case.status = "approved"
    else:
        case.status = {
            "reject": "rejected",
            "return": "returned",
            "cancel": "cancelled",
        }[action]
    case.current_reviewers = []
    event(db, user, case, action, reason)
    return True


def actionable_condition(kind, object_column, user):
    pending = select(m.ApprovalCase.id).where(
        m.ApprovalCase.kind == kind,
        m.ApprovalCase.object_id == object_column,
        m.ApprovalCase.status == "pending",
    )
    assigned = pending.where(m.ApprovalCase.current_reviewers.contains([user.id]))
    return or_(~exists(pending), exists(assigned))


def can_read(db, user, case):
    return (
        user.role == "owner"
        or user.id in case.blocked_users
        or permitted(db, user, case.branch_id, case.kind, case_employees(db, case))
    )


def output(db, user, case, history=False):
    employees = case_employees(db, case)

    def names(ids):
        return [{"id": uid, "name": db.get(m.User, uid).name} for uid in ids]

    result = {
        key: getattr(case, key)
        for key in (
            "id",
            "kind",
            "object_id",
            "version",
            "object_version",
            "cycle",
            "current_step",
            "status",
            "created_at",
        )
    }
    result.update(
        name=employees[0].name,
        path=PATHS[case.kind],
        steps=[
            {"name": step["name"], "reviewers": names(step["reviewers"])}
            for step in case.steps
        ],
        can_act=case.status == "pending"
        and user.id in case.current_reviewers
        and user.id not in case.blocked_users
        and permitted(db, user, case.branch_id, case.kind, employees),
        can_reroute=user.role == "owner" and case.status == "pending",
    )
    if history:
        result["events"] = [
            {
                "version": e.version,
                "action": e.action,
                "reason": e.reason,
                "actor": db.get(m.User, e.actor_id).name,
                "created_at": e.created_at,
                "snapshot": e.snapshot,
            }
            for e in db.scalars(
                select(m.ApprovalCaseEvent)
                .where(m.ApprovalCaseEvent.case_id == case.id)
                .order_by(m.ApprovalCaseEvent.version.desc())
                .limit(100)
            )
        ]
    return result


def summary(db, user, kind, item):
    case = db.scalar(
        select(m.ApprovalCase)
        .where(m.ApprovalCase.kind == kind, m.ApprovalCase.object_id == item.id)
        .order_by(m.ApprovalCase.cycle.desc())
        .limit(1)
    )
    if not case or (
        kind == "task"
        and item.status == "submitted"
        and case.status != "pending"
        and item.version > case.object_version
    ):
        return None
    return {
        "case_id": case.id,
        "step": min(case.current_step + 1, len(case.steps)),
        "total": len(case.steps),
        "status": case.status,
        "label": case.steps[min(case.current_step, len(case.steps) - 1)]["name"],
        "can_act": case.status == "pending"
        and user.id in case.current_reviewers
        and user.id not in case.blocked_users
        and permitted(db, user, case.branch_id, kind, case_employees(db, case)),
    }


def progress(db, kind, item):
    context = db.info.get("access_context", {})
    user = db.get(m.User, context.get("user_id")) if context.get("user_id") else None
    return summary(db, user, kind, item) if user else None


@router.get("/approval-workflows")
def definitions(user=Depends(owner), db=Depends(get_db)):
    result = []
    for kind in CAPS:
        row = latest_definition(db, user.branch_id, kind)
        result.append(
            {
                "kind": kind,
                "version": row.version if row else 0,
                "active": row.active if row else False,
                "steps": row.steps if row else [],
                "reason": row.reason if row else "",
            }
        )
    return result


@router.post("/approval-workflows/{kind}", status_code=201)
def configure(
    kind: Kind, data: DefinitionInput, user=Depends(owner), db=Depends(get_db)
):
    svc.lock_branch(db, user)
    old = latest_definition(db, user.branch_id, kind)
    svc.expected(old.version if old else 0, data.expected_version)
    steps = [step.model_dump() for step in data.steps]
    if data.active:
        steps = checked_steps(db, user.branch_id, kind, steps)
    row = m.ApprovalDefinition(
        branch_id=user.branch_id,
        kind=kind,
        version=data.expected_version + 1,
        active=data.active,
        steps=steps,
        actor_id=user.id,
        reason=data.reason,
    )
    db.add(row)
    db.flush()
    svc.audit(db, user, "workflow.configure", row.id)
    return {"version": row.version, "active": row.active}


@router.get("/approval-workflows/reviewers")
def reviewers(
    kind: Kind,
    page: int = Query(1, ge=1),
    q: str = Query("", max_length=120),
    user=Depends(owner),
    db=Depends(get_db),
):
    owned = (
        select(m.Employee.user_id)
        .join(m.BranchOwnership, m.BranchOwnership.branch_id == m.Employee.branch_id)
        .where(m.BranchOwnership.user_id == user.id)
    )
    candidates = db.scalars(
        select(m.User)
        .where(m.User.active.is_(True), or_(m.User.id == user.id, m.User.id.in_(owned)))
        .order_by(m.User.name, m.User.id)
    ).all()
    eligible = [
        {"user_id": account.id, "name": account.name}
        for account in candidates
        if q.casefold() in account.name.casefold()
        and permitted(db, account, user.branch_id, kind)
    ]
    return {"items": eligible[(page - 1) * 30 : page * 30], "total": len(eligible)}


@router.get("/approval-cases")
def cases(
    page: int = Query(1, ge=1),
    status: Literal["pending", "all"] = "pending",
    user=Depends(actor),
    db=Depends(get_db),
):
    query = select(m.ApprovalCase).where(m.ApprovalCase.branch_id == user.branch_id)
    if user.role != "owner":
        filters = [m.ApprovalCase.blocked_users.contains([user.id])]
        filters.extend(
            and_(
                m.ApprovalCase.kind == kind,
                employee_condition(
                    db, m.ApprovalCase.employee_id, cap, include_own=False
                ),
                exists(
                    select(m.Swap.id).where(
                        m.Swap.id == m.ApprovalCase.object_id,
                        employee_condition(
                            db, m.Swap.recipient_id, cap, include_own=False
                        ),
                    )
                )
                if kind == "swap"
                else True,
            )
            for kind, cap in CAPS.items()
        )
        query = query.where(or_(*filters))
    if status == "pending":
        query = query.where(m.ApprovalCase.status == "pending")
    total = db.scalar(select(func.count()).select_from(query.subquery()))
    rows = db.scalars(
        query.order_by(m.ApprovalCase.created_at.desc(), m.ApprovalCase.id)
        .offset((page - 1) * 30)
        .limit(30)
    ).all()
    return {"items": [output(db, user, row) for row in rows], "total": total}


@router.get("/approval-cases/state/{kind}/{oid}")
def state(kind: Kind, oid: str, user=Depends(actor), db=Depends(get_db)):
    item = db.get(MODELS[kind], oid)
    if not item or item.branch_id != user.branch_id:
        raise HTTPException(404, "Không tìm thấy yêu cầu.")
    row = db.scalar(
        select(m.ApprovalCase)
        .where(m.ApprovalCase.kind == kind, m.ApprovalCase.object_id == oid)
        .order_by(m.ApprovalCase.cycle.desc())
        .limit(1)
    )
    if (
        row
        and kind == "task"
        and item.status == "submitted"
        and row.status != "pending"
        and item.version > row.object_version
    ):
        row = None
    if row:
        if not can_read(db, user, row):
            raise HTTPException(404, "Không tìm thấy quy trình.")
        return output(db, user, row, True)
    emp_ids = (
        [item.requester_id, item.recipient_id] if kind == "swap" else [item.employee_id]
    )
    employees = [db.get(m.Employee, eid) for eid in emp_ids]
    if user.id not in [employee.user_id for employee in employees] and not permitted(
        db, user, item.branch_id, kind, employees
    ):
        raise HTTPException(404, "Không tìm thấy yêu cầu.")
    return {
        "legacy": True,
        "can_act": permitted(db, user, item.branch_id, kind, employees)
        and user.id not in [employee.user_id for employee in employees],
    }


@router.get("/approval-cases/{case_id}")
def detail(case_id: str, user=Depends(actor), db=Depends(get_db)):
    row = db.get(m.ApprovalCase, case_id)
    if not row or row.branch_id != user.branch_id or not can_read(db, user, row):
        raise HTTPException(404, "Không tìm thấy quy trình.")
    return output(db, user, row, True)


@router.post("/approval-cases/{case_id}/reroute")
def reroute(case_id: str, data: RerouteInput, user=Depends(owner), db=Depends(get_db)):
    svc.lock_branch(db, user)
    row = svc.scoped(db, m.ApprovalCase, case_id, user.branch_id)
    svc.expected(row.version, data.version)
    if row.status != "pending":
        raise HTTPException(409, "Quy trình đã kết thúc.")
    prefix = deepcopy(row.steps[: row.current_step])
    steps = prefix + [step.model_dump() for step in data.steps]
    if len(steps) > 5:
        raise HTTPException(422, "Tổng quy trình tối đa5bước.")
    # Completed reviewers may have since lost authority; only new future people need live authority.
    completed = {uid for step in prefix for uid in step["reviewers"]}
    future = checked_steps(
        db,
        user.branch_id,
        row.kind,
        [step.model_dump() for step in data.steps],
        case_employees(db, row),
        set(row.blocked_users) | completed,
    )
    item = db.get(MODELS[row.kind], row.object_id)
    svc.expected(item.version, row.object_version)
    item.version += 1
    row.object_version = item.version
    row.version += 1
    row.steps = prefix + future
    row.current_reviewers = future[0]["reviewers"]
    event(db, user, row, "reroute", data.reason)
    return output(db, user, row)
