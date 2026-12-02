"""Scoped contract directory and atomic import of the supplied workbook layout."""

import base64
import calendar
from datetime import date, datetime, time, timedelta, timezone
from hashlib import sha256
import json
from typing import Literal
from zoneinfo import ZoneInfo
from fastapi import APIRouter, Depends, HTTPException, Query
from pydantic import Field, ValidationError
from sqlalchemy import select, func, case, and_
from sqlalchemy.orm import aliased
from . import models as m, services as svc, contracts as core
from .db import get_db
from .security import owner
from .schemas import Schema
from .employee_xlsx import read_tables, excel_date, workbook_bytes

router = APIRouter(prefix="/api/v1/contract-records")
ZONE = ZoneInfo("Asia/Ho_Chi_Minh")
HEADERS = [
    "Mã nhân viên",
    "Nhân viên",
    "Email",
    "Mẫu hợp đồng",
    "Mã hợp đồng",
    "Thời hạn hợp đồng",
    "Ngày bắt đầu hợp đồng",
    "Ngày ký trên hợp đồng",
    "Trạng thái ký",
]
TYPES = {
    "probation": "Hợp đồng thử việc",
    "fixed": "HĐLĐ xác định thời hạn (≤ 36 tháng)",
    "indefinite": "HĐLĐ không xác định thời hạn",
    "other": "Khác",
}


def plus_months(day, months):
    number = day.year * 12 + day.month - 1 + months
    year, month = divmod(number, 12)
    try:
        return day.replace(
            year=year,
            month=month + 1,
            day=min(day.day, calendar.monthrange(year, month + 1)[1]),
        )
    except (ValueError, OverflowError):
        raise HTTPException(
            422, "Ngày và thời hạn hợp đồng vượt giới hạn lịch."
        ) from None


class RecordInput(Schema):
    employee_id: str
    code: str = Field(default="", max_length=80)
    contract_type: Literal["probation", "fixed", "indefinite", "other"]
    template_revision_id: str
    term_months: int | None = Field(default=None, ge=1, le=600)
    start_day: date
    end_day: date | None = None
    signed_on: date
    signature_status: Literal["unsigned", "signed"] = "unsigned"
    kind: Literal["main", "addendum"] = "main"
    parent_id: str | None = None


def convert(db, user, data):
    emp = svc.scoped(db, m.Employee, data.employee_id, user.branch_id)
    if not emp.active:
        raise HTTPException(422, "Nhân viên đã lưu trữ.")
    rev = db.get(m.ContractTemplateRevision, data.template_revision_id)
    if not rev:
        raise HTTPException(422, "Không tìm thấy mẫu hợp đồng.")
    template = svc.scoped(db, m.ContractTemplate, rev.template_id, user.branch_id)
    if (
        not template.active
        or template.kind != data.kind
        or template.version != rev.revision
    ):
        raise HTTPException(
            422, "Chọn phiên bản mẫu hiện tại, đang dùng và đúng loại hợp đồng/phụ lục."
        )
    end = data.end_day
    if data.contract_type == "indefinite" and (end or data.term_months):
        raise HTTPException(
            422, "Hợp đồng không xác định thời hạn không nhập kỳ hạn hoặc ngày hết hạn."
        )
    if data.term_months:
        expected = plus_months(data.start_day, data.term_months) - timedelta(days=1)
        if end and end != expected:
            raise HTTPException(422, "Ngày hết hạn không khớp thời hạn tháng.")
        end = expected
    if data.contract_type == "fixed" and (
        not end or end >= plus_months(data.start_day, 36)
    ):
        raise HTTPException(
            422, "Hợp đồng xác định thời hạn cần ngày hết hạn trong 36 tháng."
        )
    if end and end < data.start_day:
        raise HTTPException(422, "Ngày hết hạn phải từ ngày bắt đầu.")
    start_at = datetime.combine(data.start_day, time.min, ZONE).astimezone(timezone.utc)
    end_at = (
        datetime.combine(end + timedelta(days=1), time.min, ZONE).astimezone(
            timezone.utc
        )
        if end
        else None
    )
    code = data.code.strip()
    if code and db.scalar(
        select(m.EmploymentContract.id).where(
            m.EmploymentContract.branch_id == user.branch_id,
            m.EmploymentContract.code == code,
        )
    ):
        raise HTTPException(409, "Mã hợp đồng đã tồn tại trong chi nhánh.")
    if data.kind == "addendum":
        if not data.parent_id:
            raise HTTPException(422, "Phụ lục cần hợp đồng chính.")
        parent = svc.scoped(db, m.EmploymentContract, data.parent_id, user.branch_id)
        if (
            parent.kind != "main"
            or parent.employee_id != emp.id
            or parent.ended
            or not parent.active_revision
        ):
            raise HTTPException(
                422, "Phụ lục cần hợp đồng chính đã phát hành của cùng nhân viên."
            )
        pv = core.revision_for(db, parent, parent.active_revision)
        if start_at < pv.start_at or (pv.end_at and (not end_at or end_at > pv.end_at)):
            raise HTTPException(422, "Kỳ phụ lục phải nằm trong kỳ hợp đồng chính.")
    return core.Create(
        employee_id=emp.id,
        code=code or None,
        kind=data.kind,
        parent_id=data.parent_id,
        title=rev.title,
        body=None,
        template_revision_id=rev.id,
        start_at=start_at,
        end_at=end_at,
        details={
            "contract_type": data.contract_type,
            "term_months": data.term_months,
            "signed_on": data.signed_on.isoformat(),
            "signature_status": data.signature_status,
        },
    )


def save(db, user, data):
    payload = convert(db, user, data)
    if not payload.code:
        from .owner_settings import contract_code

        prefix = "PL" if data.kind == "addendum" else "HD"
        number = (
            db.scalar(
                select(func.count())
                .select_from(m.EmploymentContract)
                .where(m.EmploymentContract.branch_id == user.branch_id)
            )
            or 0
        ) + 1
        while db.scalar(
            select(m.EmploymentContract.id).where(
                m.EmploymentContract.branch_id == user.branch_id,
                m.EmploymentContract.code
                == contract_code(
                    db, user.branch_id, number, data.start_day.year, prefix
                ),
            )
        ):
            number += 1
        payload.code = contract_code(
            db, user.branch_id, number, data.start_day.year, prefix
        )
    return core.create(payload, user, db)


@router.post("", status_code=201)
def create_record(data: RecordInput, user=Depends(owner), db=Depends(get_db)):
    svc.lock_branch(db, user)
    return save(db, user, data)


def directory_query(user):
    current = aliased(m.ContractRevision)
    active = aliased(m.ContractRevision)
    template = aliased(m.ContractTemplateRevision)
    now = m.now()
    state = case(
        (m.EmploymentContract.id.is_(None), "missing"),
        (m.EmploymentContract.ended.is_(True), "ended"),
        (m.EmploymentContract.active_revision.is_(None), "draft"),
        (active.end_at <= now, "expired"),
        (active.start_at > now, "upcoming"),
        (active.end_at <= now + timedelta(days=30), "soon"),
        else_="effective",
    )
    query = (
        select(
            m.Employee,
            m.EmploymentContract,
            current,
            template.title.label("template_name"),
            state.label("state"),
        )
        .select_from(m.Employee)
        .outerjoin(
            m.EmploymentContract,
            and_(
                m.EmploymentContract.employee_id == m.Employee.id,
                m.EmploymentContract.branch_id == user.branch_id,
            ),
        )
        .outerjoin(
            current,
            and_(
                current.contract_id == m.EmploymentContract.id,
                current.revision == m.EmploymentContract.latest_revision,
            ),
        )
        .outerjoin(
            active,
            and_(
                active.contract_id == m.EmploymentContract.id,
                active.revision == m.EmploymentContract.active_revision,
            ),
        )
        .outerjoin(template, template.id == current.template_revision_id)
        .where(m.Employee.branch_id == user.branch_id, m.Employee.active.is_(True))
    )
    return query, current, state


@router.get("")
def directory(
    q: str = Query("", max_length=120),
    department_id: str = "",
    status: str = "",
    contract_type: str = "",
    signature_status: str = "",
    kind: str = "",
    page: int = Query(1, ge=1),
    page_size: int = Query(20, ge=1, le=100),
    user=Depends(owner),
    db=Depends(get_db),
):
    query, revision, state = directory_query(user)
    grouped = query.subquery()
    stats = dict(
        db.execute(
            select(grouped.c.state, func.count()).group_by(grouped.c.state)
        ).all()
    )
    if department_id:
        query = query.where(m.Employee.department_id == department_id)
    if q:
        query = query.where(
            m.Employee.name.icontains(q, autoescape=True)
            | m.Employee.code.icontains(q, autoescape=True)
        )
    if status:
        if status not in {
            "missing",
            "ended",
            "draft",
            "expired",
            "upcoming",
            "soon",
            "effective",
        }:
            raise HTTPException(422, "Trạng thái hợp đồng không hợp lệ.")
        query = query.where(state == status)
    if contract_type:
        if contract_type not in TYPES:
            raise HTTPException(422, "Loại hợp đồng không hợp lệ.")
        query = query.where(revision.details["contract_type"].astext == contract_type)
    if signature_status:
        if signature_status not in ("signed", "unsigned"):
            raise HTTPException(422, "Trạng thái ký không hợp lệ.")
        query = query.where(
            revision.details["signature_status"].astext == signature_status
        )
    if kind:
        if kind not in ("main", "addendum"):
            raise HTTPException(422, "Loại hồ sơ không hợp lệ.")
        query = query.where(m.EmploymentContract.kind == kind)
    total = db.scalar(select(func.count()).select_from(query.subquery()))
    rows = db.execute(
        query.order_by(
            m.Employee.name, m.Employee.id, m.EmploymentContract.created_at.desc()
        )
        .offset((page - 1) * page_size)
        .limit(page_size)
    ).all()
    return {
        "items": [
            {
                "employee_id": emp.id,
                "employee_name": emp.name,
                "employee_code": emp.code,
                "state": status_value,
                "template_name": title,
                "contract": core.contract_dict(db, user, contract)
                if contract
                else None,
            }
            for emp, contract, rev, title, status_value in rows
        ],
        "total": total,
        "summary": {
            key: stats.get(key, 0)
            for key in ("effective", "soon", "expired", "missing")
        },
    }


class ImportInput(Schema):
    text_limits = {"file_base64": 810000}
    file_base64: str = Field(min_length=4, max_length=810000)
    kind: Literal["main", "addendum"] = "main"
    preview_digest: str = ""


def read_contracts(encoded):
    return read_tables(encoded, HEADERS)


def prepare(db, user, data):
    raw, tables = read_contracts(data.file_base64)
    try:
        _, refs = read_tables(data.file_base64, ["Tên mẫu", "Loại hợp đồng"])
        types = {
            x["Tên mẫu"].strip(): x["Loại hợp đồng"].strip() for _, x in refs[0]["rows"]
        }
    except HTTPException:
        types = {}
    branch = db.get(m.Branch, user.branch_id)
    seen, rows = set(), []
    for number, source in tables[0]["rows"]:
        errors, payload, emp = [], None, None
        try:
            code = source.get("Mã nhân viên", "").strip()
            emp = db.scalar(
                select(m.Employee).where(
                    m.Employee.branch_id == user.branch_id,
                    m.Employee.code == code,
                    m.Employee.active.is_(True),
                )
            )
            if not emp:
                raise ValueError(
                    "Không tìm thấy mã nhân viên đang làm việc trong chi nhánh."
                )
            if (
                source.get("Nhân viên", "").strip()
                and source["Nhân viên"].strip() != emp.name
            ):
                raise ValueError("Tên nhân viên không khớp mã nhân viên.")
            email = source.get("Email", "").strip().lower()
            if email and email != (emp.profile_data or {}).get("email", "").lower():
                raise ValueError("Email không khớp hồ sơ nhân viên.")
            name = source.get("Mẫu hợp đồng", "").strip()
            templates = db.execute(
                select(m.ContractTemplateRevision, m.ContractTemplate)
                .join(
                    m.ContractTemplate,
                    m.ContractTemplate.id == m.ContractTemplateRevision.template_id,
                )
                .where(
                    m.ContractTemplate.branch_id == user.branch_id,
                    m.ContractTemplate.active.is_(True),
                    m.ContractTemplate.kind == data.kind,
                    m.ContractTemplateRevision.revision == m.ContractTemplate.version,
                    m.ContractTemplateRevision.title == name,
                )
            ).all()
            if len(templates) != 1:
                raise ValueError(
                    "Không tìm thấy hoặc trùng tên mẫu đang dùng trong cơ sở. Tạo mẫu nội dung trước khi nhập."
                )
            template, _ = templates[0]
            label = types.get(name, "")
            contract_type = next(
                (key for key, value in TYPES.items() if value == label), "other"
            )
            term = source.get("Thời hạn hợp đồng", "").strip()
            if term and (not term.isdigit() or len(term) > 3):
                raise ValueError("Thời hạn hợp đồng cần số tháng nguyên dương.")
            signature = source.get("Trạng thái ký", "").strip() or "Chưa ký"
            if signature not in ("Chưa ký", "Đã ký"):
                raise ValueError("Trạng thái ký cần Chưa ký hoặc Đã ký.")
            parent_id = None
            if data.kind == "addendum":
                parents = db.scalars(
                    select(m.EmploymentContract).where(
                        m.EmploymentContract.employee_id == emp.id,
                        m.EmploymentContract.kind == "main",
                        m.EmploymentContract.ended.is_(False),
                        m.EmploymentContract.active_revision.is_not(None),
                    )
                ).all()
                if len(parents) != 1:
                    raise ValueError(
                        "Phụ lục cần duy nhất một hợp đồng chính đã phát hành; nếu có nhiều hợp đồng, thêm phụ lục thủ công."
                    )
                parent_id = parents[0].id
            payload = RecordInput(
                employee_id=emp.id,
                code=source.get("Mã hợp đồng", "").strip(),
                template_revision_id=template.id,
                contract_type=contract_type,
                term_months=int(term) if term else None,
                start_day=excel_date(
                    source.get("Ngày bắt đầu hợp đồng", ""), tables[0]["epoch"]
                ),
                signed_on=excel_date(
                    source.get("Ngày ký trên hợp đồng", ""), tables[0]["epoch"]
                ),
                signature_status="signed" if signature == "Đã ký" else "unsigned",
                kind=data.kind,
                parent_id=parent_id,
            )
            if payload.code and payload.code in seen:
                raise ValueError("Mã hợp đồng trùng trong file.")
            seen.add(payload.code)
            convert(db, user, payload)
        except ValidationError as exc:
            errors = [
                ".".join(map(str, x["loc"])) + ": " + x["msg"]
                for x in exc.errors(include_input=False, include_url=False)
            ]
        except (ValueError, HTTPException) as exc:
            errors = [str(exc.detail) if isinstance(exc, HTTPException) else str(exc)]
        rows.append(
            {
                "row": number,
                "employee_code": source.get("Mã nhân viên", ""),
                "employee_name": emp.name if emp else source.get("Nhân viên", ""),
                "code": source.get("Mã hợp đồng", ""),
                "template_name": source.get("Mẫu hợp đồng", ""),
                "errors": errors,
                "data": payload.model_dump(mode="json") if payload else None,
            }
        )
    if not rows:
        raise HTTPException(422, "File không có hợp đồng để nhập.")
    snapshot = {
        "branch": branch.revision,
        "contracts": [
            (x.id, x.version)
            for x in db.scalars(
                select(m.EmploymentContract)
                .where(m.EmploymentContract.branch_id == user.branch_id)
                .order_by(m.EmploymentContract.id)
            )
        ],
        "templates": [
            (x.id, x.version, x.active)
            for x in db.scalars(
                select(m.ContractTemplate)
                .where(m.ContractTemplate.branch_id == user.branch_id)
                .order_by(m.ContractTemplate.id)
            )
        ],
    }
    digest = sha256(
        raw
        + user.branch_id.encode()
        + data.kind.encode()
        + json.dumps([snapshot, rows], sort_keys=True, ensure_ascii=False).encode()
    ).hexdigest()
    return {
        "rows": rows,
        "total": len(rows),
        "valid": all(not x["errors"] for x in rows),
        "preview_digest": digest,
    }


@router.post("/import-preview")
def preview(data: ImportInput, user=Depends(owner), db=Depends(get_db)):
    return prepare(db, user, data)


@router.post("/import")
def commit(data: ImportInput, user=Depends(owner), db=Depends(get_db)):
    svc.lock_branch(db, user)
    review = prepare(db, user, data)
    if not data.preview_digest or review["preview_digest"] != data.preview_digest:
        raise HTTPException(
            409, "Dữ liệu đã thay đổi. Kiểm tra lại file trước khi nhập."
        )
    if not review["valid"]:
        raise HTTPException(422, "File còn dòng không hợp lệ; chưa lưu hợp đồng nào.")
    for row in review["rows"]:
        save(db, user, RecordInput.model_validate(row["data"]))
    svc.audit(db, user, "contract.import", user.branch_id)
    return {"created": review["total"]}


def encoded_file(raw, name):
    return {"filename": name, "file_base64": base64.b64encode(raw).decode()}


@router.get("/import-template")
def download_template(user=Depends(owner), db=Depends(get_db)):
    source = db.get(m.ContractImportTemplate, user.branch_id)
    if not source:
        raw = workbook_bytes(
            HEADERS,
            [],
            [
                ("Danh sách import hợp đồng", HEADERS, []),
                ("Mẫu hợp đồng", ["Tên mẫu", "Loại hợp đồng"], []),
            ],
        )
    else:
        raw = source.data
    svc.audit(db, user, "contract.import-template.download", user.branch_id)
    return encoded_file(raw, "KHub-IMPORT-HOP-DONG.xlsx")


@router.put("/import-template")
def set_template(data: ImportInput, user=Depends(owner), db=Depends(get_db)):
    svc.lock_branch(db, user)
    raw, _ = read_contracts(data.file_base64)
    row = db.get(m.ContractImportTemplate, user.branch_id)
    if not row:
        row = m.ContractImportTemplate(branch_id=user.branch_id)
        db.add(row)
    row.data, row.sha256 = raw, sha256(raw).hexdigest()
    svc.audit(db, user, "contract.import-template.set", user.branch_id)
    return {"sha256": row.sha256}


@router.get("/export")
def export(user=Depends(owner), db=Depends(get_db)):
    query, _, _ = directory_query(user)
    records = []
    template_types = {}
    for emp, contract, rev, title, state in db.execute(query):
        if not contract:
            continue
        info = rev.details or {}
        template_types.setdefault(title, set()).add(info.get("contract_type", "other"))
        records.append(
            [
                emp.code,
                emp.name,
                (emp.profile_data or {}).get("email", ""),
                title or "",
                contract.code or "",
                info.get("term_months") or "",
                rev.start_at.astimezone(ZONE).date().isoformat(),
                info.get("signed_on", ""),
                "Đã ký" if info.get("signature_status") == "signed" else "Chưa ký",
            ]
        )
    templates = []
    for row in db.scalars(
        select(m.ContractTemplate).where(
            m.ContractTemplate.branch_id == user.branch_id,
            m.ContractTemplate.active.is_(True),
        )
    ):
        version = core.template_dict(db, row)
        categories = template_types.get(version["title"], {"other"})
        category = next(iter(categories)) if len(categories) == 1 else "other"
        templates.append([version["title"], TYPES.get(category, TYPES["other"])])
    svc.audit(db, user, "contract.export.xlsx", user.branch_id)
    return encoded_file(
        workbook_bytes(
            HEADERS,
            records,
            [
                ("Danh sách import hợp đồng", HEADERS, records),
                ("Mẫu hợp đồng", ["Tên mẫu", "Loại hợp đồng"], templates),
            ],
        ),
        "KHub-hop-dong.xlsx",
    )
