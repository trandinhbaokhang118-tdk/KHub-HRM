"""Branch-scoped classifications; archived references remain readable."""

from typing import Literal
from fastapi import APIRouter, Depends, HTTPException, Query
from pydantic import Field
from sqlalchemy import select, func
from . import models as m, services as svc
from .db import get_db
from .schemas import Schema
from .security import manager, owner
from .profiles import snapshot, record

router = APIRouter(prefix="/api/v1/catalog")
Kind = Literal["position", "level", "area"]


class Create(Schema):
    kind: Kind
    name: str = Field(min_length=2, max_length=80)
    description: str = Field(default="", max_length=1000)


class Edit(Create):
    version: int = Field(ge=1)
    active: bool = Field(strict=True)
    reason: str = Field(min_length=3, max_length=500)


class Classification(Schema):
    version: int = Field(ge=1)
    position_id: str | None = None
    level_id: str | None = None
    area_id: str | None = None
    reason: str = Field(min_length=3, max_length=500)


def output(db, row):
    field = getattr(m.Employee, row.kind + "_id")
    count = db.scalar(
        select(func.count())
        .select_from(m.Employee)
        .where(m.Employee.branch_id == row.branch_id, field == row.id)
    )
    return {
        **{
            k: getattr(row, k)
            for k in ("id", "kind", "name", "description", "active", "version")
        },
        "employee_count": count,
    }


@router.get("")
def entries(
    kind: Kind,
    q: str = Query("", max_length=120),
    page: int = Query(1, ge=1),
    user=Depends(manager),
    db=Depends(get_db),
):
    query = select(m.CatalogEntry).where(
        m.CatalogEntry.branch_id == user.branch_id, m.CatalogEntry.kind == kind
    )
    if q:
        term = "%" + q.replace("%", r"\%").replace("_", r"\_") + "%"
        query = query.where(m.CatalogEntry.name.ilike(term))
    total = db.scalar(select(func.count()).select_from(query.subquery()))
    rows = db.scalars(
        query.order_by(
            m.CatalogEntry.active.desc(), m.CatalogEntry.name, m.CatalogEntry.id
        )
        .offset((page - 1) * 30)
        .limit(30)
    ).all()
    return {"items": [output(db, row) for row in rows], "total": total}


@router.post("", status_code=201)
def create(data: Create, user=Depends(owner), db=Depends(get_db)):
    svc.lock_branch(db, user)
    row = m.CatalogEntry(branch_id=user.branch_id, **data.model_dump())
    db.add(row)
    db.flush()
    svc.audit(db, user, "catalog.create", row.id)
    return output(db, row)


@router.put("/{cid}")
def edit(cid: str, data: Edit, user=Depends(owner), db=Depends(get_db)):
    branch = svc.lock_branch(db, user)
    row = svc.scoped(db, m.CatalogEntry, cid, user.branch_id)
    svc.expected(row.version, data.version)
    if data.kind != row.kind:
        raise HTTPException(422, "Không chuyển loại danh mục đã lưu.")
    if row.kind == "position" and data.name != row.name:
        for emp in db.scalars(
            select(m.Employee).where(
                m.Employee.branch_id == user.branch_id, m.Employee.position_id == row.id
            )
        ).all():
            before = snapshot(emp)
            emp.position = data.name
            emp.version += 1
            record(db, user, emp, before, data.reason)
        branch.revision += 1
    row.name, row.description, row.active = data.name, data.description, data.active
    row.version += 1
    svc.audit(db, user, "catalog.update", row.id)
    db.flush()
    return output(db, row)


@router.put("/employees/{eid}")
def classify(eid: str, data: Classification, user=Depends(owner), db=Depends(get_db)):
    branch = svc.lock_branch(db, user)
    emp = svc.scoped(db, m.Employee, eid, user.branch_id)
    if emp.user_id and db.get(m.User, emp.user_id).role != "employee":
        raise HTTPException(403, "Không thay đổi hồ sơ tài khoản đặc quyền.")
    svc.expected(emp.version, data.version)
    before = snapshot(emp)
    for kind in ("position", "level", "area"):
        field = kind + "_id"
        cid = getattr(data, field)
        if cid:
            row = svc.scoped(db, m.CatalogEntry, cid, user.branch_id)
            if row.kind != kind or (not row.active and getattr(emp, field) != cid):
                raise HTTPException(422, "Danh mục khác loại hoặc đã ngừng sử dụng.")
            if kind == "position":
                emp.position = row.name
        setattr(emp, field, cid)
    emp.version += 1
    branch.revision += 1
    record(db, user, emp, before, data.reason)
    svc.audit(db, user, "employee.classification", emp.id)
    return svc.employee_dict(db, emp)
