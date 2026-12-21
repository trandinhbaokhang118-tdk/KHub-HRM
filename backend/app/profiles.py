"""Profile decisions preserve before/after evidence and live branch scope."""

from datetime import date
from typing import Literal
from fastapi import APIRouter, Depends, HTTPException, Query
from pydantic import Field, field_validator, model_validator
from sqlalchemy import select, func
from . import models as m, services as svc
from .db import get_db
from .schemas import Schema
from .security import actor, owner, is_manager, own_employee
from .profile_identity import router as identity_router

router = APIRouter(prefix="/api/v1")

OWN_PROFILE_FIELDS = (
    "birth_date",
    "gender",
    "email",
    "phone",
    "emergency_phone",
    "marital_status",
    "ethnicity",
    "religion",
    "identity_type",
    "identity_number",
    "identity_date",
    "province",
    "ward",
    "address",
    "current_province",
    "current_ward",
    "current_address",
    "bank",
    "bank_account",
    "join_date",
    "work_form",
    "salary_accounting",
    "official_salary",
    "kpi_salary",
    "probation_basis",
    "probation_end",
    "probation_salary",
)


@router.get("/mobile/own-profile")
def own_profile(user=Depends(actor), db=Depends(get_db)):
    """Return the signed-in employee's profile within the active branch."""
    employee = own_employee(db, user)
    department = (
        db.get(m.Department, employee.department_id) if employee.department_id else None
    )
    level = db.get(m.CatalogEntry, employee.level_id) if employee.level_id else None
    personal = employee.profile_data or {}
    return {
        "name": employee.name,
        "version": employee.version,
        "code": employee.code,
        "position": employee.position,
        "department": department.name if department else None,
        "level": level.name
        if level and level.branch_id == employee.branch_id
        else None,
        "employment_status": employee.employment_status,
        "personal": {key: personal.get(key) for key in OWN_PROFILE_FIELDS},
        "identity_front_saved": bool(personal.get("identity_front")),
        "identity_back_saved": bool(personal.get("identity_back")),
    }


class DepartmentCreate(Schema):
    name: str = Field(min_length=2, max_length=80)
    description: str = Field(default="", max_length=2000)
    active: bool = True


class DepartmentEdit(DepartmentCreate):
    active: bool = True
    version: int = Field(ge=1)


class Lifecycle(Schema):
    department_id: str | None = None
    employment_status: Literal["unspecified", "probation", "permanent", "part_time"]
    position: str = Field(min_length=1, max_length=80)
    reason: str = Field(min_length=3, max_length=500)
    version: int = Field(ge=1)


class BasicProfileChanges(Schema):
    birth_date: date
    gender: Literal["Nam", "Nữ", "Khác", "Chưa cung cấp"]
    email: str = Field(max_length=120, pattern=r"^[^\s@]+@[^\s@]+\.[^\s@]+$")
    phone: str = Field(pattern=r"^(0[0-9]{8,10}|\+[0-9]{8,15})$")

    bank: str | None = Field(default=None, max_length=80)
    bank_account: str | None = Field(default=None, max_length=40, pattern=r"^[0-9]*$")
    province: str | None = Field(default=None, max_length=80)
    ward: str | None = Field(default=None, max_length=80)
    address: str | None = Field(default=None, max_length=240)
    current_province: str | None = Field(default=None, max_length=80)
    current_ward: str | None = Field(default=None, max_length=80)
    current_address: str | None = Field(default=None, max_length=240)

    @model_validator(mode="after")
    def complete_address_and_bank(self):
        for fields in (
            ("bank", "bank_account"),
            ("province", "ward", "address"),
            ("current_province", "current_ward", "current_address"),
        ):
            values = [getattr(self, field) for field in fields]
            if all(value is None for value in values):
                continue
            if any(value is None for value in values) or (
                any(values) and not all(values)
            ):
                raise ValueError(
                    "Điền đủ thông tin trong cùng nhóm ngân hàng hoặc địa chỉ."
                )
        return self

    @field_validator("birth_date")
    @classmethod
    def past_birth_date(cls, value):
        if value > date.today():
            raise ValueError("Ngày sinh không được ở tương lai.")
        return value


class AdditionalProfileChanges(Schema):
    emergency_phone: str = Field(pattern=r"^(0[0-9]{8,10}|\+[0-9]{8,15})?$")
    marital_status: Literal["", "Chưa kết hôn", "Kết hôn", "Góa", "Ly hôn/Ly thân"]
    ethnicity: str = Field(max_length=80)
    religion: str = Field(max_length=100)


class Request(Schema):
    additional_changes: AdditionalProfileChanges | None = None
    basic_changes: BasicProfileChanges | None = None
    name: str = Field(min_length=2, max_length=120)
    reason: str = Field(min_length=3, max_length=500)


class Decision(Schema):
    version: int = Field(ge=1)
    reason: str = Field(min_length=1)
    text_limits = {"reason": None}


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
    return dict(
        id=item.id,
        name=item.name,
        description=item.description,
        active=item.active,
        version=item.version,
    )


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
    item = m.Department(organization_id=organization(db, user), **data.model_dump())
    db.add(item)
    db.flush()
    svc.audit(db, user, "department.create", item.id)
    return department_dict(item)


DEPARTMENT_TEMPLATES = (
    "Bộ phận Kế toán",
    "Bộ phận Phục vụ",
    "Bộ phận Quản lý",
    "Bộ phận Thu ngân",
)


class DepartmentTemplates(Schema):
    names: list[str] = Field(min_length=1, max_length=4)


@router.post("/departments/templates", status_code=201)
def department_templates(
    data: DepartmentTemplates, user=Depends(owner), db=Depends(get_db)
):
    if any(name not in DEPARTMENT_TEMPLATES for name in data.names):
        raise HTTPException(422, "Bộ phận mẫu không hợp lệ.")
    svc.lock_branch(db, user)
    org_id = organization(db, user)
    existing = set(
        db.scalars(
            select(m.Department.name).where(m.Department.organization_id == org_id)
        ).all()
    )
    created = []
    for name in dict.fromkeys(data.names):
        if name in existing:
            continue
        item = m.Department(
            organization_id=org_id, name=name, description="", active=True
        )
        db.add(item)
        db.flush()
        svc.audit(db, user, "department.create", item.id)
        created.append(department_dict(item))
    return {"items": created}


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
    item.description = data.description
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
    position_changed = emp.position_id is not None and emp.position != data.position
    if emp.position != data.position:
        emp.position_id = None
    emp.position = data.position
    if position_changed:
        svc.preserve_published(db, branch)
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
                workflow=progress(db, "profile", x),
                name=x.name,
                reason=x.reason,
                basic_changes=x.basic_changes,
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
    if data.basic_changes and data.additional_changes:
        raise HTTPException(422, "Chỉ gửi một nhóm thông tin mỗi lần.")
    changes = data.basic_changes or data.additional_changes
    item = m.ProfileRequest(
        branch_id=user.branch_id,
        employee_id=emp.id,
        employee_version=emp.version,
        name=emp.name if data.additional_changes else data.name,
        reason=data.reason,
        basic_changes=changes.model_dump(mode="json", exclude_none=True)
        if changes
        else None,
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
        name_changed = emp.name != item.name
        if name_changed or item.basic_changes:
            svc.expected(emp.version, item.employee_version)
        account = db.get(m.User, emp.user_id) if emp.user_id else None
        if not emp.active or not account or not account.active or account.role != "employee":
            raise HTTPException(409, "Nhân viên không còn hoạt động.")
        from .approval_workflows import gate_decision

        if not gate_decision(db, user, item, "profile", "approve", data.reason):
            return {"status": "pending", "version": item.version}
        if name_changed or item.basic_changes:
            before = snapshot(emp)
            if item.basic_changes:
                emp.profile_data = {**(emp.profile_data or {}), **item.basic_changes}
            emp.name = item.name
            emp.version += 1
            db.get(m.User, emp.user_id).name = item.name
            event_reason = data.reason
            if item.basic_changes:
                event_reason = "Cập nhật thông tin cá nhân. " + event_reason
            record(db, user, emp, before, event_reason)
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
    outcome = {"approve": "duyệt", "reject": "từ chối", "cancel": "hủy"}[action]
    svc.notify(
        db,
        emp.id,
        f"[{branch.name[:60]}] {user.name[:80]} vừa {outcome} yêu cầu thay đổi hồ sơ của bạn.",
    )
    return {"status": item.status, "version": item.version}


# Owner account metadata: never used to grant attendance rights or calculate pay.
ACCOUNT_SECTIONS = {
    "basic": {
        "last_name",
        "first_name",
        "email",
        "phone",
        "birth_date",
        "gender",
        "bank",
        "bank_account",
        "province",
        "ward",
        "address",
        "current_province",
        "current_ward",
        "current_address",
    },
    "identity": {"identity_number", "identity_date"},
    "additional": {"emergency_phone", "marital_status", "ethnicity", "religion"},
    "work": {"work_form", "join_date", "department", "level", "position"},
    "attendance": {"attendance_note"},
    "documents": {"documents_note"},
    "contract": {"contract_note"},
    "salary": {"salary_note"},
    "tax": {
        "foreign_worker",
        "insurance",
        "insurance_salary",
        "tax_participation",
        "tax_method",
        "dependants",
        "tax_code",
        "tax_date",
        "tax_address",
    },
}


class AccountProfileEdit(Schema):
    version: int = Field(ge=0)
    values: dict[str, str]

    @field_validator("values")
    @classmethod
    def validate_values(cls, values):
        import re

        if len(values) > 20 or any(len(v) > 500 for v in values.values()):
            raise ValueError("Thông tin vượt giới hạn cho phép.")
        for key in ("birth_date", "identity_date", "join_date", "tax_date"):
            if values.get(key):
                parsed = date.fromisoformat(values[key])
                if key in ("birth_date", "identity_date") and parsed > date.today():
                    raise ValueError("Ngày sinh/ngày cấp không được ở tương lai.")
        for key in ("phone", "emergency_phone"):
            if values.get(key) and not re.fullmatch(
                r"(0[0-9]{8,10}|\+[0-9]{8,15})", values[key]
            ):
                raise ValueError("Số điện thoại không hợp lệ.")
        if values.get("email") and not re.fullmatch(
            r"[^\s@]+@[^\s@]+\.[^\s@]+", values["email"]
        ):
            raise ValueError("Email không hợp lệ.")
        if values.get("bank_account") and not values["bank_account"].isdigit():
            raise ValueError("Số tài khoản chỉ gồm chữ số.")
        return values


@router.get("/account/profile")
def account_profile(user=Depends(owner), db=Depends(get_db)):
    record = db.get(m.AccountProfile, user.id)
    return {
        "personal": {
            k: v
            for k, v in record.data.items()
            if k not in ("identity_front", "identity_back")
        }
        if record
        else {},
        "identity_front_saved": bool(record and record.data.get("identity_front")),
        "identity_back_saved": bool(record and record.data.get("identity_back")),
        "version": record.version if record else 0,
    }


@router.put("/account/profile/{section}")
def account_profile_edit(
    section: str, payload: AccountProfileEdit, user=Depends(owner), db=Depends(get_db)
):
    if section not in ACCOUNT_SECTIONS or not set(payload.values).issubset(
        ACCOUNT_SECTIONS[section]
    ):
        raise HTTPException(422, "Trường hồ sơ không hợp lệ.")
    if section == "basic" and any(
        not payload.values.get(key, "").strip()
        for key in (
            "last_name",
            "first_name",
            "email",
            "phone",
            "birth_date",
            "gender",
            "province",
            "ward",
            "address",
            "current_province",
            "current_ward",
            "current_address",
        )
    ):
        raise HTTPException(422, "Vui lòng điền đủ thông tin bắt buộc.")
    # Lock the parent row as well: serializes the first insert, not only updates.
    # Match the document editor's branch -> account lock order.
    svc.lock_branch(db, user)
    db.scalar(select(m.User).where(m.User.id == user.id).with_for_update())
    record = db.get(m.AccountProfile, user.id)
    svc.expected(record.version if record else 0, payload.version)
    if not record:
        record = m.AccountProfile(user_id=user.id, data={}, version=0)
        db.add(record)
    record.data = {**record.data, **payload.values}
    record.version += 1
    svc.audit(db, user, f"account_profile.{section}", user.id)
    return account_profile(user, db)


@router.get("/employee-records/{eid}/activity")
def employee_activity(
    eid: str, page: int = Query(1, ge=1), user=Depends(owner), db=Depends(get_db)
):
    svc.scoped(db, m.Employee, eid, user.branch_id)
    labels = {
        "employee.create": "Tạo hồ sơ nhân viên",
        "employee.update": "Cập nhật thông tin nhân viên",
        "employee.archive": "Cho nhân viên nghỉ việc",
        "employee.record.save": "Lưu hồ sơ nhân viên",
        "profile.employment": "Cập nhật thông tin công việc",
    }
    criteria = (
        m.Audit.branch_id == user.branch_id,
        m.Audit.resource_id == eid,
        m.Audit.action.in_(list(labels))
        | m.Audit.action.startswith("employee.profile_section.", autoescape=True),
    )
    rows = db.scalars(
        select(m.Audit)
        .where(*criteria)
        .order_by(m.Audit.created_at.desc(), m.Audit.id.desc())
        .offset((page - 1) * 30)
        .limit(30)
    )
    return {
        "items": [
            {
                "id": row.id,
                "label": labels.get(row.action),
                "section": row.action.split(".")[-1],
                "created_at": row.created_at,
            }
            for row in rows
        ],
        "total": db.scalar(select(func.count()).select_from(m.Audit).where(*criteria)),
    }


@router.get("/account/profile-history")
def account_profile_history(
    page: int = Query(1, ge=1), user=Depends(owner), db=Depends(get_db)
):
    criteria = (
        m.Audit.actor_id == user.id,
        m.Audit.resource_id == user.id,
        m.Audit.action.startswith("account_profile."),
    )
    items = db.scalars(
        select(m.Audit)
        .where(*criteria)
        .order_by(m.Audit.created_at.desc(), m.Audit.id.desc())
        .offset((page - 1) * 30)
        .limit(30)
    )
    return {
        "items": [
            {
                "id": row.id,
                "section": row.action.split(".")[-1],
                "created_at": row.created_at,
            }
            for row in items
        ],
        "total": db.scalar(select(func.count()).select_from(m.Audit).where(*criteria)),
    }


router.include_router(identity_router)


@router.put("/employee-records/{eid}/sections/{section}")
def employee_profile_section(
    eid: str,
    section: str,
    payload: AccountProfileEdit,
    user=Depends(owner),
    db=Depends(get_db),
):
    if section not in {
        "basic",
        "additional",
        "attendance",
        "tax",
        "documents",
        "contract",
        "salary",
    } or not set(payload.values).issubset(ACCOUNT_SECTIONS[section]):
        raise HTTPException(422, "Trường hồ sơ không hợp lệ.")
    branch = svc.lock_branch(db, user)
    emp = svc.scoped(db, m.Employee, eid, user.branch_id)
    svc.expected(emp.version, payload.version)
    if emp.user_id and db.get(m.User, emp.user_id).role != "employee":
        raise HTTPException(403, "Không thay đổi hồ sơ tài khoản đặc quyền.")
    if section == "basic":
        if not payload.values.get("last_name") or not payload.values.get("first_name"):
            raise HTTPException(422, "Vui lòng nhập họ và tên.")
        if (
            max(len(payload.values["last_name"]), len(payload.values["first_name"]))
            > 80
            or len(payload.values["last_name"] + " " + payload.values["first_name"])
            > 120
        ):
            raise HTTPException(
                422, "Họ tên tối đa 120 ký tự, mỗi phần tối đa 80 ký tự."
            )
        try:
            BasicProfileChanges(
                **{
                    k: v
                    for k, v in payload.values.items()
                    if k not in {"last_name", "first_name"}
                }
            )
        except ValueError:
            raise HTTPException(422, "Thông tin cơ bản chưa hợp lệ.")
    before = snapshot(emp)
    emp.profile_data = {**(emp.profile_data or {}), **payload.values}
    if section == "basic":
        emp.name = payload.values["last_name"] + " " + payload.values["first_name"]
    emp.version += 1
    branch.revision += 1
    record(db, user, emp, before, "Cập nhật " + section)
    svc.audit(db, user, "employee.profile_section." + section, emp.id)
    return {"version": emp.version}
