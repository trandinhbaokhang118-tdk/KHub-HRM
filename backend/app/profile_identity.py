"""Private identity documents, scoped to the account or owner-managed employee."""

from datetime import datetime
from typing import Literal
from zoneinfo import ZoneInfo
from fastapi import APIRouter, Depends, HTTPException, Response
from pydantic import Field, model_validator
from sqlalchemy import select
from . import models as m, services as svc
from .db import get_db
from .schemas import Schema
from .security import actor, owner, own_employee

router = APIRouter()


class Identity(Schema):
    version: int = Field(ge=0)
    identity_type: Literal["cccd", "passport"]
    identity_number: str = Field(min_length=5, max_length=20)
    identity_date: str
    front: str | None = Field(default=None, max_length=410000)
    back: str | None = Field(default=None, max_length=410000)
    text_limits = {"front": 410000, "back": 410000}

    @model_validator(mode="after")
    def valid(self):
        import re
        from datetime import date

        if self.identity_type == "cccd" and not re.fullmatch(
            r"[0-9]{12}", self.identity_number
        ):
            raise ValueError("Số CCCD cần 12 chữ số.")
        if self.identity_type == "passport" and not re.fullmatch(
            r"[A-Za-z0-9]{5,20}", self.identity_number
        ):
            raise ValueError("Số hộ chiếu gồm 5–20 chữ hoặc số.")
        issued = date.fromisoformat(self.identity_date)
        if (
            not date(1900, 1, 1)
            <= issued
            <= datetime.now(ZoneInfo("Asia/Ho_Chi_Minh")).date()
        ):
            raise ValueError("Ngày cấp không hợp lệ hoặc ở tương lai.")
        return self


def result(data, version):
    return {
        "version": version,
        "identity_type": data.get("identity_type", "cccd"),
        "identity_number": data.get("identity_number", ""),
        "identity_date": data.get("identity_date", ""),
        "front": data.get("identity_front"),
        "back": data.get("identity_back"),
    }


def apply(data, payload):
    import base64
    from .private_files import decode

    same = data.get("identity_type", "cccd") == payload.identity_type
    images = {}
    for side in ("front", "back"):
        if side == "back" and payload.identity_type == "passport":
            images["identity_back"] = None
            continue
        value = getattr(payload, side)
        if value:
            raw, mime = decode(value, True)
            images["identity_" + side] = {
                "mime": mime,
                "base64": base64.b64encode(raw).decode(),
            }
        elif same and data.get("identity_" + side):
            images["identity_" + side] = data["identity_" + side]
        else:
            raise HTTPException(422, "Vui lòng bổ sung đủ ảnh giấy tờ.")
    return {
        **data,
        **images,
        "identity_type": payload.identity_type,
        "identity_number": payload.identity_number,
        "identity_date": payload.identity_date,
    }


def account(db, user, lock=False):
    if lock:
        svc.lock_branch(db, user)
        db.scalar(select(m.User).where(m.User.id == user.id).with_for_update())
    return db.get(m.AccountProfile, user.id)


@router.get("/account/identity")
def account_get(response: Response, user=Depends(owner), db=Depends(get_db)):
    response.headers["Cache-Control"] = "private, no-store"
    row = account(db, user)
    return result(row.data if row else {}, row.version if row else 0)


@router.put("/account/identity")
def account_save(payload: Identity, user=Depends(owner), db=Depends(get_db)):
    row = account(db, user, True)
    svc.expected(row.version if row else 0, payload.version)
    data = apply(row.data if row else {}, payload)
    if not row:
        row = m.AccountProfile(user_id=user.id, data={}, version=0)
        db.add(row)
    row.data = data
    row.version += 1
    svc.audit(db, user, "account_profile.identity", user.id)
    return {"version": row.version}


@router.get("/employee-records/{eid}/identity")
def employee_get(eid: str, response: Response, user=Depends(owner), db=Depends(get_db)):
    response.headers["Cache-Control"] = "private, no-store"
    emp = svc.scoped(db, m.Employee, eid, user.branch_id)
    return result(emp.profile_data or {}, emp.version)


@router.put("/employee-records/{eid}/identity")
def employee_save(eid: str, payload: Identity, user=Depends(owner), db=Depends(get_db)):
    svc.lock_branch(db, user)
    emp = svc.scoped(db, m.Employee, eid, user.branch_id)
    svc.expected(emp.version, payload.version)
    emp.profile_data = apply(emp.profile_data or {}, payload)
    emp.version += 1
    svc.audit(db, user, "employee.identity.update", emp.id)
    return {"version": emp.version}


@router.get("/mobile/own-identity")
def own_get(response: Response, user=Depends(actor), db=Depends(get_db)):
    response.headers["Cache-Control"] = "private, no-store"
    emp = own_employee(db, user)
    return result(emp.profile_data or {}, emp.version)


@router.put("/mobile/own-identity")
def own_save(payload: Identity, user=Depends(actor), db=Depends(get_db)):
    svc.lock_branch(db, user)
    emp = own_employee(db, user)
    svc.expected(emp.version, payload.version)
    emp.profile_data = apply(emp.profile_data or {}, payload)
    emp.version += 1
    svc.audit(db, user, "employee.identity.self_update", emp.id)
    return {"version": emp.version}
