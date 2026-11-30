"""Profile decisions preserve before/after evidence and live branch scope."""

from typing import Literal
from fastapi import APIRouter, Depends, HTTPException, Query
from pydantic import Field
from sqlalchemy import select, func
from . import models as m, services as svc
from .db import get_db
from .schemas import Schema
from .security import actor, owner, is_manager, own_employee

router = APIRouter(prefix="/api/v1")


class DepartmentCreate(Schema):
    name: str = Field(min_length=2, max_length=80)


class DepartmentEdit(DepartmentCreate):
    active: bool = True
    version: int = Field(ge=1)


class Lifecycle(Schema):
    department_id: str | None = None
    employment_status: Literal["unspecified", "probation", "permanent", "part_time"]
    position: str = Field(min_length=1, max_length=80)
    reason: str = Field(min_length=3, max_length=500)
    version: int = Field(ge=1)


class Request(Schema):
    name: str = Field(min_length=2, max_length=120)
    reason: str = Field(min_length=3, max_length=500)


class Decision(Schema):
    version: int = Field(ge=1)
    reason: str = Field(min_length=3, max_length=500)


def organization(db, user):
    branch = db.get(m.Branch, user.branch_id)
    if not branch.organization_id:
        raise HTTPException(409, "Cơ sở chưa được gắn doanh nghiệp.")
    return branch.organization_id


def snapshot(emp):
    return dict(
        name=emp.name,
        position=emp.position,
        position_id=emp.position_id,
        level_id=emp.level_id,
        area_id=emp.area_id,
        department_id=emp.department_id,
        employment_status=emp.employment_status,
        active=emp.active,
    )


def record(db, user, emp, before, reason):
    db.add(
        m.ProfileEvent(
            branch_id=user.branch_id,
            employee_id=emp.id,
            actor_id=user.id,
            before=before,
            after=snapshot(emp),
            reason=reason,
        )
    )


def department_dict(item):
    return dict(id=item.id, name=item.name, active=item.active, version=item.version)


@router.get("/departments")
def departments(user=Depends(actor), db=Depends(get_db)):
    return [
        department_dict(x)
        for x in db.scalars(
            select(m.Department)
            .where(m.Department.organization_id == organization(db, user))
            .order_by(m.Department.name)
        )
    ]


@router.post("/departments", status_code=201)
def department_create(data: DepartmentCreate, user=Depends(owner), db=Depends(get_db)):
    svc.lock_branch(db, user)
    item = m.Department(organization_id=organization(db, user), name=data.name)
    db.add(item)
    db.flush()
    svc.audit(db, user, "department.create", item.id)
    return department_dict(item)


@router.put("/departments/{did}")
def department_edit(
    did: str, data: DepartmentEdit, user=Depends(owner), db=Depends(get_db)
):
    svc.lock_branch(db, user)
    item = db.scalar(
        select(m.Department).where(m.Department.id == did).with_for_update()
    )
    if not item or item.organization_id != organization(db, user):
        raise HTTPException(404, "Không tìm thấy bộ phận.")
    svc.expected(item.version, data.version)
    item.name = data.name
    item.active = data.active
    item.version += 1
    svc.audit(db, user, "department.update", item.id)
    return department_dict(item)


@router.put("/employees/{eid}/employment")
def employment(eid: str, data: Lifecycle, user=Depends(owner), db=Depends(get_db)):
    branch = svc.lock_branch(db, user)
    emp = svc.scoped(db, m.Employee, eid, user.branch_id)
    svc.expected(emp.version, data.version)
    if data.department_id:
        dept = db.get(m.Department, data.department_id)
        if (
            not dept
            or dept.organization_id != organization(db, user)
            or not dept.active
        ):
            raise HTTPException(422, "Bộ phận không hợp lệ trong doanh nghiệp.")
    if emp.user_id and db.get(m.User, emp.user_id).role != "employee":
        raise HTTPException(403, "Không sửa tài khoản đặc quyền qua hồ sơ.")
    before = snapshot(emp)
    emp.department_id = data.department_id
    emp.employment_status = data.employment_status
    if emp.position != data.position:
        emp.position_id = None
    emp.position = data.position
    emp.version += 1
    record(db, user, emp, before, data.reason)
    svc.audit(db, user, "profile.employment", emp.id)
    branch.revision += 1
    return svc.employee_dict(db, emp)


@router.get("/employees/{eid}/profile-history")
def history(eid: str, user=Depends(actor), db=Depends(get_db)):
    svc.scoped(db, m.Employee, eid, user.branch_id)
    if not is_manager(user) and own_employee(db, user).id != eid:
        raise HTTPException(404, "Không tìm thấy hồ sơ.")
    return [
        dict(
            before=x.before,
            after=x.after,
            reason=x.reason,
            actor=db.get(m.User, x.actor_id).name,
            created_at=x.created_at,
        )
        for x in db.scalars(
            select(m.ProfileEvent)
            .where(
                m.ProfileEvent.employee_id == eid,
                m.ProfileEvent.branch_id == user.branch_id,
            )
            .order_by(m.ProfileEvent.created_at.desc())
            .limit(100)
        )
    ]


@router.get("/profile-requests")
def requests(page: int = Query(1, ge=1), user=Depends(actor), db=Depends(get_db)):
    from .approval_workflows import progress
    stmt = select(m.ProfileRequest).where(m.ProfileRequest.branch_id == user.branch_id)
    from .authorization import employee_condition

    stmt = stmt.where(employee_condition(db, m.ProfileRequest.employee_id))
    if not is_manager(user):
        stmt = stmt.where(m.ProfileRequest.employee_id == own_employee(db, user).id)
    total = db.scalar(select(func.count()).select_from(stmt.subquery()))
    return {
        "items": [
            dict(
                id=x.id,
                employee_id=x.employee_id,
                current_name=db.get(m.Employee, x.employee_id).name,
                workflow=progress(db,"profile",x),
                name=x.name,
                reason=x.reason,
                status=x.status,
                version=x.version,
                decision_reason=x.decision_reason,
            )
            for x in db.scalars(
                stmt.order_by(m.ProfileRequest.created_at.desc())
                .offset((page - 1) * 30)
                .limit(30)
            )
        ],
        "total": total,
    }


@router.post("/profile-requests", status_code=201)
def request_profile(data: Request, user=Depends(actor), db=Depends(get_db)):
    svc.lock_branch(db, user)
    emp = own_employee(db, user)
    if not emp.active:
        raise HTTPException(403, "Hồ sơ đã ngừng hoạt động.")
    item = m.ProfileRequest(
        branch_id=user.branch_id,
        employee_id=emp.id,
        employee_version=emp.version,
        **data.model_dump(),
    )
    db.add(item)
    db.flush()
    svc.audit(db, user, "profile.request", item.id)
    from .approval_workflows import start_case

    start_case(db, user, item, "profile")
    return {"id": item.id}


@router.post("/profile-requests/{rid}/{action}")
def decide(
    rid: str, action: str, data: Decision, user=Depends(actor), db=Depends(get_db)
):
    branch = svc.lock_branch(db, user)
    item = svc.scoped(db, m.ProfileRequest, rid, user.branch_id)
    emp = db.get(m.Employee, item.employee_id)
    if action == "cancel":
        if emp.user_id != user.id:
            raise HTTPException(404, "Không tìm thấy yêu cầu.")
    elif action in ("approve", "reject"):
        if not is_manager(user) or emp.user_id == user.id:
            raise HTTPException(403, "Cần người quản lý khác phê duyệt.")
    else:
        raise HTTPException(404, "Thao tác không hợp lệ.")
    svc.expected(item.version, data.version)
    if item.status != "pending":
        raise HTTPException(409, "Yêu cầu đã xử lý.")
    if action == "approve":
        svc.expected(emp.version, item.employee_version)
        if not emp.active or not emp.user_id or not db.get(m.User, emp.user_id).active:
            raise HTTPException(409, "Nhân viên không còn hoạt động.")
        from .approval_workflows import gate_decision

        if not gate_decision(db, user, item, "profile", "approve", data.reason):
            return {"status": "pending", "version": item.version}
        before = snapshot(emp)
        emp.name = item.name
        emp.version += 1
        db.get(m.User, emp.user_id).name = item.name
        record(db, user, emp, before, data.reason)
        branch.revision += 1
    if action != "approve":
        from .approval_workflows import gate_decision

        gate_decision(db, user, item, "profile", action, data.reason)
    item.status = {"approve": "approved", "reject": "rejected", "cancel": "cancelled"}[
        action
    ]
    item.version += 1
    item.decided_by = user.id
    item.decision_reason = data.reason
    svc.audit(db, user, "profile." + action, item.id)
    svc.notify(db, emp.id, "Yêu cầu hồ sơ đã xử lý: " + item.status)
    return {"status": item.status, "version": item.version}
