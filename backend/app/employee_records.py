"""Owner-managed full employee records and atomic XLSX preview/import."""

import base64
from datetime import date
from hashlib import sha256
import json
import re
import unicodedata
from typing import Literal
from fastapi import APIRouter, Depends, HTTPException
from pydantic import Field, ValidationError, model_validator
from sqlalchemy import select
from . import models as m, schemas as s, services as svc
from .api import employee_write, account_invitation
from .db import get_db
from .security import owner
from .employee_xlsx import HEADERS, PROBATION, read_tables, excel_date, workbook_bytes

router = APIRouter(prefix="/api/v1/employee-records")


class Personal(s.Schema):
    last_name: str = Field(min_length=1, max_length=80)
    first_name: str = Field(min_length=1, max_length=80)
    email: str = Field(max_length=120)
    phone: str = Field(max_length=20)
    join_date: date
    birth_date: date | None = None
    gender: Literal["Nam", "Nữ", "Khác", "Chưa cung cấp"]
    work_form: Literal["FULLTIME", "PARTTIME"] = "FULLTIME"
    official_salary: int = Field(default=0, ge=0, le=1000000000000)
    kpi_salary: int = Field(default=0, ge=0, le=1000000000000)
    salary_accounting: str = Field(default="Theo chi nhánh chấm công", max_length=120)
    province: str = Field(default="", max_length=80)
    ward: str = Field(default="", max_length=80)
    address: str = Field(default="", max_length=240)
    bank: str = Field(default="", max_length=80)
    bank_account: str = Field(default="", max_length=40)
    identity_type: Literal["cccd", "passport"] = "cccd"
    identity_number: str = Field(default="", max_length=20)
    identity_date: date | None = None
    probation_basis: str = Field(default="", max_length=120)
    probation_end: date | None = None
    probation_salary_type: str = Field(default="", max_length=120)
    probation_salary: int = Field(default=0, ge=0, le=1000000000000)
    auto_complete_probation: bool = False

    @model_validator(mode="after")
    def validate_record(self):
        if not re.fullmatch(r"[^\s@]+@[^\s@]+\.[^\s@]+", self.email):
            raise ValueError("Email không hợp lệ.")
        if not re.fullmatch(r"(?:0[0-9]{8,10}|\+[0-9]{8,15})", self.phone):
            raise ValueError("Số điện thoại cần nhập dạng văn bản, đủ số và số 0 đầu.")
        if self.birth_date and self.birth_date > self.join_date:
            raise ValueError("Ngày sinh phải trước ngày gia nhập.")
        if self.probation_end and self.probation_end < self.join_date:
            raise ValueError("Ngày kết thúc thử việc phải từ ngày gia nhập.")
        if self.auto_complete_probation:
            raise ValueError(
                "Chưa bật tự động hoàn thành thử việc; chọn Không và xử lý chuyển chính thức qua hồ sơ."
            )
        if (
            self.work_form == "PARTTIME"
            and max(self.official_salary, self.probation_salary) > 100000000
        ):
            raise ValueError("Đơn giá PARTTIME theo giờ tối đa 100.000.000đ.")
        return self


class Record(s.EmployeeCreate):
    send_invitation: bool = True
    code: str = Field(default="", max_length=40, pattern=r"^[A-Za-z0-9_-]*$")
    department_id: str
    position_id: str
    level_id: str | None = None
    employment_status: Literal["probation", "permanent"] = "permanent"
    personal: Personal
    version: int | None = Field(default=None, ge=1)
    identity_front: str | None = Field(default=None, max_length=410000)
    identity_back: str | None = Field(default=None, max_length=410000)
    text_limits = {"identity_front": 410000, "identity_back": 410000}


class ImportFile(s.Schema):
    file_base64: str = Field(min_length=4, max_length=810000)
    sheet: str = ""
    mode: Literal["create", "upsert"] = "create"
    preview_digest: str = ""
    create_invitations: bool = False
    send_invitation_email: bool = False
    text_limits = {"file_base64": 810000}


def normalized(value):
    return "".join(
        c
        for c in unicodedata.normalize("NFD", value.strip().lower())
        if not unicodedata.combining(c)
    ).replace("đ", "d")


def salary_spec(data):
    amount = data.personal.official_salary
    if data.employment_status == "probation" and data.personal.probation_salary > 0:
        if data.personal.probation_salary_type not in ("", "Mức lương thử việc"):
            raise HTTPException(
                422, "Hiện nhận mức lương thử việc cố định; chưa tự suy kiểu phần trăm."
            )
        amount = data.personal.probation_salary
    return (
        {
            "effective_day": data.personal.join_date,
            "hourly_vnd": amount if data.personal.work_form == "PARTTIME" else None,
            "monthly_vnd": amount if data.personal.work_form == "FULLTIME" else None,
        }
        if amount > 0
        else None
    )


def validate_salary(db, employee, data):
    spec = salary_spec(data)
    if not spec or not employee:
        return spec
    day = spec["effective_day"].isoformat()
    rate = db.scalar(
        select(m.WageRate).where(
            m.WageRate.retired_at.is_(None),
            m.WageRate.employee_id == employee.id,
            m.WageRate.effective_day == day,
        )
    )
    if rate:
        if (
            rate.hourly_vnd == spec["hourly_vnd"]
            and rate.monthly_vnd == spec["monthly_vnd"]
        ):
            return None
        raise HTTPException(
            409,
            "Đã có đơn giá khác tại ngày gia nhập; cập nhật đơn giá với ngày hiệu lực mới trong mục Lương.",
        )
    from .payroll import check_rate_period

    check_rate_period(db, employee.id, day)
    return spec


def lookup(db, user, model, value, kind=None):
    if not value:
        return None
    if model is m.Department:
        org = db.get(m.Branch, user.branch_id).organization_id
        stmt = select(model).where(model.organization_id == org, model.active.is_(True))
    else:
        stmt = select(model).where(
            model.branch_id == user.branch_id,
            model.kind == kind,
            model.active.is_(True),
        )
    matches = [
        x.id for x in db.scalars(stmt) if normalized(x.name) == normalized(str(value))
    ]
    if len(matches) != 1:
        raise ValueError(
            f"Không tìm thấy hoặc trùng tên danh mục: {value}. Tạo/chỉnh danh mục trước khi nhập."
        )
    return matches[0]


def check_new_identity(db, branch_id, personal):
    row = db.get(m.OwnerHrmSettings, (branch_id, "employees"))
    if not row or not row.values.get("require_identity"):
        return
    number = personal.identity_number.strip()
    pattern = r"[0-9]{12}" if personal.identity_type == "cccd" else r"[A-Za-z0-9]{5,20}"
    if not re.fullmatch(pattern, number):
        raise HTTPException(
            422,
            "Chi nhánh yêu cầu số CCCD hoặc hộ chiếu. Tạo hồ sơ trực tiếp và nhập giấy tờ trước khi lưu.",
        )


def save(db, user, data, employee=None):
    if employee is None:
        check_new_identity(db, user.branch_id, data.personal)
    rate_spec = validate_salary(db, employee, data)
    branch = db.get(m.Branch, user.branch_id)
    department = db.get(m.Department, data.department_id)
    if (
        not department
        or department.organization_id != branch.organization_id
        or not department.active
    ):
        raise HTTPException(
            422, "Bộ phận không thuộc doanh nghiệp hoặc đã ngừng sử dụng."
        )
    for key, kind in (("position_id", "position"), ("level_id", "level")):
        value = getattr(data, key)
        if value:
            entry = db.get(m.CatalogEntry, value)
            if (
                not entry
                or entry.branch_id != branch.id
                or entry.kind != kind
                or not entry.active
            ):
                raise HTTPException(
                    422, "Chức vụ/Level không thuộc chi nhánh hoặc đã ngừng sử dụng."
                )
    if employee:
        svc.expected(employee.version, data.version or 0)
    code = data.code
    if not code:
        existing = set(
            db.scalars(select(m.Employee.code).where(m.Employee.branch_id == branch.id))
        )
        index = 1
        from .owner_settings import employee_code

        code = employee_code(db, branch.id, index)
        while code in existing:
            index += 1
            code = employee_code(db, branch.id, index)
    existing = db.scalar(
        select(m.Employee).where(
            m.Employee.branch_id == branch.id, m.Employee.code == code
        )
    )
    if existing and (not employee or existing.id != employee.id):
        raise HTTPException(409, "Mã nhân viên đã tồn tại trong chi nhánh.")
    position = db.get(m.CatalogEntry, data.position_id)
    body = {k: getattr(data, k) for k in s.EmployeeCreate.model_fields}
    body.update(
        code=code,
        name=f"{data.personal.last_name} {data.personal.first_name}",
        position=position.name,
    )
    if employee:
        body.update(version=data.version, active=employee.active)
    employee = employee_write(
        db, (s.EmployeeUpdate if employee else s.EmployeeCreate)(**body), user, employee
    )
    employee.department_id, employee.position_id, employee.level_id = (
        data.department_id,
        data.position_id,
        data.level_id,
    )
    employee.employment_status = data.employment_status
    personal = {
        **(employee.profile_data or {}),
        **data.personal.model_dump(mode="json", exclude={"identity_type"}),
    }
    if not personal.get("identity_type") and data.personal.identity_number:
        personal["identity_type"] = data.personal.identity_type
    for key in ("identity_front", "identity_back"):
        value = getattr(data, key)
        if value:
            from .private_files import decode

            raw, mime = decode(value, True)
            personal[key] = {"mime": mime, "base64": base64.b64encode(raw).decode()}
        elif employee.profile_data and key in employee.profile_data:
            personal[key] = employee.profile_data[key]
    employee.profile_data = personal
    db.flush()
    if rate_spec:
        from .payroll import Rate, refresh_rate_drafts

        rate_data = Rate(
            employee_id=employee.id,
            **rate_spec,
            reason="Đơn giá từ hồ sơ/Excel nhân viên: PARTTIME theo giờ, FULLTIME theo tháng",
        )
        # Owner may configure a new profile before an account invitation is used.
        # This grants no approved work, payroll approval, or payment authority.
        wage = m.WageRate(
            branch_id=user.branch_id,
            created_by=user.id,
            **{
                **rate_data.model_dump(),
                "effective_day": rate_data.effective_day.isoformat(),
            },
        )
        db.add(wage)
        db.flush()
        svc.audit(db, user, "payroll.rate.create", wage.id)
        refresh_rate_drafts(db, user, wage)
    svc.audit(db, user, "employee.record.save", employee.id)
    return employee


@router.post("", status_code=201)
def create(data: Record, user=Depends(owner), db=Depends(get_db)):
    branch = svc.lock_branch(db, user)
    employee = save(db, user, data)
    branch.revision += 1
    result = svc.employee_dict(db, employee)
    if data.send_invitation and not employee.user_id:
        invitation = account_invitation(employee.id, user, db)
        result["email_delivery"] = invitation["email_delivery"]
    return result


@router.post("/invitation", status_code=201)
def create_with_invitation(data: Record, user=Depends(owner), db=Depends(get_db)):
    branch = svc.lock_branch(db, user)
    if data.login or data.password:
        raise HTTPException(422, "Lời mời không tạo sẵn tài khoản đăng nhập.")
    employee = save(db, user, data)
    invitation = account_invitation(employee.id, user, db)
    branch.revision += 1
    return {"employee": svc.employee_dict(db, employee), **invitation}


@router.get("/export")
def export(has_account: bool | None = None, user=Depends(owner), db=Depends(get_db)):
    branch = db.get(m.Branch, user.branch_id)
    output, probation = [], []
    stmt = select(m.Employee).where(m.Employee.branch_id == branch.id)
    if has_account is not None:
        stmt = stmt.where(
            m.Employee.user_id.is_not(None)
            if has_account
            else m.Employee.user_id.is_(None)
        )
    for e in db.scalars(stmt.order_by(m.Employee.code)):
        p = e.profile_data or {}
        department = db.get(m.Department, e.department_id) if e.department_id else None
        level = db.get(m.CatalogEntry, e.level_id) if e.level_id else None
        output.append(
            [
                branch.name,
                e.code,
                p.get("last_name", ""),
                p.get("first_name", e.name),
                p.get("email", ""),
                p.get("gender", ""),
                p.get("phone", ""),
                p.get("join_date", ""),
                e.position,
                department.name if department else "",
                level.name if level else "",
                p.get("work_form", ""),
                p.get("official_salary", ""),
                p.get("kpi_salary", ""),
                p.get("salary_accounting", ""),
                p.get("birth_date", ""),
            ]
        )
        if e.employment_status == "probation":
            row = output.pop()
            probation.append(
                row
                + [
                    p.get("probation_basis", ""),
                    p.get("probation_end", ""),
                    p.get("probation_salary_type", ""),
                    p.get("probation_salary", 0),
                    "Không",
                ]
            )
    svc.audit(db, user, "employee.export", branch.id)
    return {
        "file_base64": base64.b64encode(
            workbook_bytes(
                HEADERS,
                output,
                [
                    ("Danh sách nhân viên chính thức", HEADERS, output),
                    ("Danh sách nhân viên thử việc", HEADERS + PROBATION, probation),
                ],
            )
        ).decode(),
        "filename": "KHub-nhan-vien.xlsx",
        "count": len(output) + len(probation),
    }


@router.get("/template")
def template(user=Depends(owner)):
    return {
        "file_base64": base64.b64encode(
            workbook_bytes(
                HEADERS,
                [],
                [
                    ("Danh sách nhân viên chính thức", HEADERS, []),
                    ("Danh sách nhân viên thử việc", HEADERS + PROBATION, []),
                ],
            )
        ).decode(),
        "filename": "KHub-mau-nhan-vien.xlsx",
    }


def prepare(db, user, data):
    raw, tables = read_tables(data.file_base64)
    table = next((x for x in tables if x["name"] == data.sheet), tables[0])
    if data.sheet and table["name"] != data.sheet:
        raise HTTPException(422, "Sheet được chọn không tồn tại.")
    branch = db.get(m.Branch, user.branch_id)
    rows, seen = [], set()
    for number, source in table["rows"]:
        errors, payload, existing = [], None, None
        try:
            if normalized(source.get("Chi nhánh", "")) != normalized(branch.name):
                raise ValueError(
                    "Chi nhánh trên dòng phải trùng chi nhánh đang chọn; không nhập chéo cơ sở."
                )
            code = source.get("Mã nhân viên", "").strip()
            if code and code in seen:
                raise ValueError("Mã nhân viên bị lặp trong file.")
            if code:
                seen.add(code)
            existing = (
                db.scalar(
                    select(m.Employee).where(
                        m.Employee.branch_id == branch.id, m.Employee.code == code
                    )
                )
                if code
                else None
            )
            if existing and data.mode == "create":
                raise ValueError(
                    "Mã đã tồn tại; chọn cập nhật theo mã nếu muốn sửa hồ sơ."
                )
            if (
                existing
                and data.create_invitations
                and (existing.user_id or not existing.active)
            ):
                raise ValueError("Chỉ mời hồ sơ đang hoạt động và chưa có tài khoản.")

            def money(key):
                v = str(source.get(key, "0") or "0").strip()
                if not re.fullmatch(r"\d+(?:\.0+)?", v):
                    raise ValueError(
                        f"{key}: nhập số nguyên, không dùng dấu phân cách hoặc công thức."
                    )
                if len(v.split(".")[0]) > 13:
                    raise ValueError(f"{key}: mức tiền vượt giới hạn.")
                return int(v.split(".")[0])

            p = dict(
                last_name=source.get("Họ nhân viên", ""),
                first_name=source.get("Tên nhân viên", ""),
                email=source.get("Email", ""),
                phone=source.get("Số điện thoại", ""),
                gender=source.get("Giới tính", ""),
                join_date=excel_date(source.get("Ngày gia nhập", ""), table["epoch"]),
                birth_date=excel_date(source.get("Sinh nhật", ""), table["epoch"]),
                work_form=source.get("Hình thức", "").upper(),
                official_salary=money("Mức lương chính thức"),
                kpi_salary=money("Mức lương KPI"),
                salary_accounting=source.get("Kiểu hạch toán lương", ""),
                probation_basis=source.get("Thử việc theo", ""),
                probation_end=excel_date(
                    source.get("Ngày kết thúc thử việc", ""), table["epoch"]
                ),
                probation_salary_type=source.get("Kiểu tính lương thử việc", ""),
                probation_salary=money("Mức lương thử việc"),
                auto_complete_probation=normalized(
                    source.get("Tự động hoàn thành thử việc", "Không")
                )
                not in ("khong", "", "false", "0"),
            )
            if existing:
                p = {
                    **{
                        k: v
                        for k, v in (existing.profile_data or {}).items()
                        if k in Personal.model_fields
                    },
                    **p,
                }
            payload = Record(
                code=code,
                name=f"{p['last_name']} {p['first_name']}",
                department_id=lookup(db, user, m.Department, source.get("Bộ Phận", ""))
                or "",
                position_id=lookup(
                    db, user, m.CatalogEntry, source.get("Chức vụ", ""), "position"
                )
                or "",
                level_id=lookup(
                    db, user, m.CatalogEntry, source.get("Level", ""), "level"
                ),
                personal=p,
                employment_status="probation" if table["probation"] else "permanent",
                version=existing.version if existing else None,
                weekly_minutes=existing.weekly_minutes if existing else 2400,
                target_minutes=existing.target_minutes if existing else 1920,
                skills=[
                    {"skill_id": x.skill_id, "level": x.level}
                    for x in db.scalars(
                        select(m.EmployeeSkill).where(
                            m.EmployeeSkill.employee_id == existing.id
                        )
                    )
                ]
                if existing
                else [],
            )
            if not payload.department_id or not payload.position_id:
                raise ValueError("Bộ phận và chức vụ là bắt buộc.")
            if existing is None:
                check_new_identity(db, user.branch_id, payload.personal)
            validate_salary(db, existing, payload)
        except ValidationError as exc:
            errors = [
                ".".join(map(str, e["loc"])) + ": " + e["msg"]
                for e in exc.errors(include_input=False, include_url=False)
            ]
        except ValueError as exc:
            errors = [str(exc)]
        except HTTPException as exc:
            errors = [str(exc.detail)]
        rows.append(
            {
                "row": number,
                "code": source.get("Mã nhân viên", ""),
                "email": source.get("Email", ""),
                "name": f"{source.get('Họ nhân viên', '')} {source.get('Tên nhân viên', '')}",
                "action": "update" if existing else "create",
                "employee_id": existing.id if existing else None,
                "errors": errors,
                "data": payload.model_dump(mode="json") if payload else None,
            }
        )
    if not rows:
        raise HTTPException(422, "Sheet không có nhân viên để nhập.")
    digest = sha256(
        raw
        + branch.id.encode()
        + str(branch.revision).encode()
        + str(data.create_invitations).encode()
        + str(data.send_invitation_email).encode()
        + json.dumps(rows, sort_keys=True, ensure_ascii=False).encode()
    ).hexdigest()
    return {
        "sheets": [x["name"] for x in tables],
        "sheet": table["name"],
        "rows": rows,
        "valid": all(not x["errors"] for x in rows),
        "preview_digest": digest,
        "total": len(rows),
    }


@router.post("/import-preview")
def preview(data: ImportFile, user=Depends(owner), db=Depends(get_db)):
    return prepare(db, user, data)


@router.post("/import")
def commit(data: ImportFile, user=Depends(owner), db=Depends(get_db)):
    branch = svc.lock_branch(db, user)
    result = prepare(db, user, data)
    if not data.preview_digest or result["preview_digest"] != data.preview_digest:
        raise HTTPException(
            409, "File hoặc dữ liệu đã đổi; kiểm tra lại trước khi nhập."
        )
    if not result["valid"]:
        raise HTTPException(422, "File còn lỗi; chưa lưu nhân viên nào.")
    invitations = []
    deliveries = []
    for row in result["rows"]:
        employee = (
            db.get(m.Employee, row["employee_id"]) if row["employee_id"] else None
        )
        employee = save(db, user, Record(**row["data"]), employee)
        if data.create_invitations or (
            data.send_invitation_email and not employee.user_id and employee.active
        ):
            invitation = account_invitation(employee.id, user, db)
            deliveries.append(
                {
                    "employee_id": employee.id,
                    "email": employee.profile_data.get("email", ""),
                    **invitation["email_delivery"],
                }
            )
            invitations.append(
                {
                    "employee_id": employee.id,
                    "name": employee.name,
                    "email": employee.profile_data.get("email", ""),
                    **invitation,
                }
            )
    svc.preserve_published(db, branch)
    branch.revision += 1
    return {
        "created": sum(x["action"] == "create" for x in result["rows"]),
        "updated": sum(x["action"] == "update" for x in result["rows"]),
        **({"invitations": invitations} if data.create_invitations else {}),
        **(
            {"email_deliveries": deliveries}
            if data.send_invitation_email or data.create_invitations
            else {}
        ),
    }


@router.get("/{eid}")
def detail(eid: str, user=Depends(owner), db=Depends(get_db)):
    employee = svc.scoped(db, m.Employee, eid, user.branch_id)
    return {
        **svc.employee_dict(db, employee),
        "personal": {
            k: v
            for k, v in (employee.profile_data or {}).items()
            if k not in ("identity_front", "identity_back")
        },
        "identity_front_saved": bool(
            (employee.profile_data or {}).get("identity_front")
        ),
        "identity_back_saved": bool((employee.profile_data or {}).get("identity_back")),
    }


@router.put("/{eid}")
def update(eid: str, data: Record, user=Depends(owner), db=Depends(get_db)):
    branch = svc.lock_branch(db, user)
    employee = svc.scoped(db, m.Employee, eid, user.branch_id)
    employee = save(db, user, data, employee)
    svc.preserve_published(db, branch)
    branch.revision += 1
    svc.notify(
        db,
        employee.id,
        f"[{branch.name[:60]}] {user.name[:80]} vừa cập nhật thông tin hồ sơ của bạn.",
    )
    return svc.employee_dict(db, employee)
