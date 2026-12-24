"""Branch catalog and owner membership are enforced independently of UI context."""

from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy import select, func
from pydantic import Field, model_validator
import base64
import re
import qrcode
from qrcode.image.svg import SvgPathFillImage
from .config import ORIGIN
from . import models as m, services as svc
from .db import get_db
from .security import actor, owner, require_live_session
from .schemas import Schema
from .admin_operations import platform_admin

router = APIRouter(prefix="/api/v1")


class BranchCreate(Schema):
    name: str = Field(min_length=2, max_length=120)
    address: str = Field(default="", max_length=240)
    province: str = Field(default="", max_length=80)
    ward: str = Field(default="", max_length=80)
    address_detail: str = Field(default="", max_length=160)

    @model_validator(mode="after")
    def structured_address(self):
        parts = [self.address_detail, self.ward, self.province]
        if any(parts):
            if not all(parts):
                raise ValueError(
                    "Nhập đủ tỉnh/thành phố, xã/phường và địa chỉ chi tiết."
                )
            self.address = ", ".join(parts)
            if len(self.address) > 240:
                raise ValueError("Địa chỉ đầy đủ không vượt quá 240 ký tự.")
        return self


class BranchEdit(BranchCreate):
    version: int = Field(ge=1)


class BranchStatus(Schema):
    active: bool
    version: int = Field(ge=1)
    reason: str = Field(min_length=5, max_length=60)


class AttendanceSetup(Schema):
    wifi_ssid: str = Field(max_length=32)
    wifi_bssid: str | None = Field(default=None, max_length=17)
    version: int = Field(ge=1)

    @model_validator(mode="after")
    def ssid_bytes(self):
        if len(self.wifi_ssid.encode("utf-8")) > 32:
            raise ValueError("Tên Wi-Fi tối đa 32 byte UTF-8.")
        if self.wifi_bssid is not None:
            self.wifi_bssid = self.wifi_bssid.strip().upper().replace("-", ":")
            if self.wifi_bssid and not re.fullmatch(
                r"(?:[0-9A-F]{2}:){5}[0-9A-F]{2}", self.wifi_bssid
            ):
                raise ValueError(
                    "Địa chỉ MAC gồm 6 cặp ký tự hex, ngăn cách bằng dấu hai chấm."
                )
            if bool(self.wifi_ssid) != bool(self.wifi_bssid):
                raise ValueError(
                    "Nhập đủ tên WiFi và địa chỉ MAC, hoặc để trống cả hai để xóa cấu hình."
                )
        return self


def visible(db, user, bid):
    branch = db.get(m.Branch, bid)
    if not branch or branch.deleted_at is not None or (
        user.role != "admin"
        and (
            user.role != "owner"
            or not db.scalar(
                select(m.BranchOwnership).where(
                    m.BranchOwnership.branch_id == bid,
                    m.BranchOwnership.user_id == user.id,
                )
            )
        )
    ):
        raise HTTPException(404, "Không tìm thấy cơ sở.")
    return branch


@router.get("/branches")
def branches(user=Depends(actor), db=Depends(get_db)):
    from .authorization import resolve_access

    home_id = db.scalar(select(m.User.branch_id).where(m.User.id == user.id))
    stmt = select(m.Branch).where(m.Branch.deleted_at.is_(None)).order_by(m.Branch.name, m.Branch.id)
    if user.role == "owner":
        stmt = stmt.join(m.BranchOwnership).where(m.BranchOwnership.user_id == user.id)
    elif user.role == "employee":
        stmt = stmt.where(
            m.Branch.id.in_(select(m.User.branch_id).where(m.User.id == user.id))
            | m.Branch.id.in_(
                select(m.BranchManagement.branch_id).where(
                    m.BranchManagement.user_id == user.id,
                    m.BranchManagement.active.is_(True),
                )
            )
            | m.Branch.id.in_(
                select(m.BranchAccessGrant.branch_id).where(
                    m.BranchAccessGrant.user_id == user.id,
                    m.BranchAccessGrant.active.is_(True),
                )
            )
        )
    rows = []
    for branch in db.scalars(stmt):
        access, _ = resolve_access(db, user, branch.id)
        if user.role == "employee" and branch.id != home_id and not access:
            continue
        employee_query = (
            select(func.count())
            .select_from(m.Employee)
            .where(m.Employee.branch_id == branch.id, m.Employee.active.is_(True))
        )
        if user.role == "employee":
            if "employees.read" in access:
                departments = access["employees.read"]
                if departments is not None:
                    employee_query = employee_query.where(
                        m.Employee.department_id.in_(departments)
                    )
            else:
                employee_query = employee_query.where(m.Employee.user_id == user.id)
        owner = db.scalar(
            select(m.User)
            .join(m.BranchOwnership, m.BranchOwnership.user_id == m.User.id)
            .where(m.BranchOwnership.branch_id == branch.id)
        )
        rows.append(
            {
                "id": branch.id,
                "name": branch.name,
                "address": branch.address,
                "province": branch.province,
                "ward": branch.ward,
                "address_detail": branch.address_detail,
                "active": branch.active,
                "demo": branch.demo,
                "version": branch.revision,
                "onboarding_pending": branch.onboarding_pending,
                "wifi_configured": bool(branch.wifi_ssid)
                if user.role == "owner"
                else None,
                "owner_name": owner.name if owner else "Chưa cấp chủ cơ sở",
                "employee_count": db.scalar(employee_query)
                if user.role != "admin"
                else None,
            }
        )
    return rows


@router.post("/branches", status_code=201)
def create(data: BranchCreate, user=Depends(owner), db=Depends(get_db)):
    svc.lock_branch(db, user)
    org = db.scalar(select(m.Organization).where(m.Organization.owner_id == user.id))
    if not org:
        org = m.Organization(owner_id=user.id, name=user.name)
        db.add(org)
        db.flush()
    branch = m.Branch(
        name=data.name,
        address=data.address,
        province=data.province,
        ward=data.ward,
        address_detail=data.address_detail,
        demo=db.get(m.Branch, user.branch_id).demo,
        organization_id=org.id,
    )
    db.add(branch)
    db.flush()
    db.add(m.BranchOwnership(branch_id=branch.id, user_id=user.id))
    svc.audit(db, user, "branch.create", branch.id)
    return {"id": branch.id}


@router.put("/branches/{bid}")
def edit(bid: str, data: BranchEdit, user=Depends(owner), db=Depends(get_db)):
    visible(db, user, bid)
    branch = db.scalar(
        select(m.Branch)
        .where(m.Branch.id == bid)
        .with_for_update()
        .execution_options(populate_existing=True)
    )
    account = db.scalar(
        select(m.User)
        .where(m.User.id == user.id)
        .with_for_update()
        .execution_options(populate_existing=True)
    )
    if not account.active or account.role != "owner":
        raise HTTPException(403, "Quyền chủ cơ sở đã bị thu hồi.")
    require_live_session(db, user)
    visible(db, user, bid)
    svc.expected(branch.revision, data.version)
    if branch.onboarding_pending:
        if not all([data.province, data.ward, data.address_detail]):
            raise HTTPException(
                422, "Nhập đủ tỉnh/thành phố, xã/phường và địa chỉ chi tiết."
            )
        branch.onboarding_pending = False
        org = db.get(m.Organization, branch.organization_id)
        if org and org.owner_id == user.id and org.name == "Doanh nghiệp mới":
            org.name = data.name
            org.version += 1
    branch.name, branch.address = data.name, data.address
    if {"province", "ward", "address_detail"} & data.model_fields_set:
        branch.province, branch.ward, branch.address_detail = (
            data.province,
            data.ward,
            data.address_detail,
        )
    elif branch.address_detail and data.address != ", ".join(
        [branch.address_detail, branch.ward, branch.province]
    ):
        # Legacy clients may replace the flat address; never leave stale components.
        branch.province = branch.ward = branch.address_detail = ""
    branch.revision += 1
    db.add(
        m.Audit(
            branch_id=bid, actor_id=user.id, action="branch.update", resource_id=bid
        )
    )
    return {"ok": True}


@router.get("/branches/{bid}/attendance-setup")
def attendance_setup(bid: str, user=Depends(owner), db=Depends(get_db)):
    branch = visible(db, user, bid)
    url = f"{ORIGIN}/attendance#branch={branch.id}"
    svg = qrcode.make(url, image_factory=SvgPathFillImage, border=4).to_string()
    return {
        "branch_id": branch.id,
        "version": branch.revision,
        "wifi_ssid": branch.wifi_ssid,
        "wifi_bssid": branch.wifi_bssid,
        "login": getattr(user, "_identity", user).login,
        "url": url,
        "image": "data:image/svg+xml;base64," + base64.b64encode(svg).decode(),
        "automatic_checkin_enabled": False,
    }


@router.put("/branches/{bid}/attendance-setup")
def save_attendance_setup(
    bid: str, data: AttendanceSetup, user=Depends(owner), db=Depends(get_db)
):
    visible(db, user, bid)
    branch = db.scalar(
        select(m.Branch)
        .where(m.Branch.id == bid)
        .with_for_update()
        .execution_options(populate_existing=True)
    )
    account = db.scalar(
        select(m.User)
        .where(m.User.id == user.id)
        .with_for_update()
        .execution_options(populate_existing=True)
    )
    if not account.active or account.role != "owner":
        raise HTTPException(403, "Quyền chủ cơ sở đã bị thu hồi.")
    require_live_session(db, user)
    visible(db, user, bid)
    if not branch.active:
        raise HTTPException(409, "Cơ sở đã ngừng hoạt động.")
    svc.expected(branch.revision, data.version)
    if data.wifi_bssid is not None:
        branch.wifi_bssid = data.wifi_bssid
    elif branch.wifi_ssid != data.wifi_ssid or not data.wifi_ssid:
        branch.wifi_bssid = ""
    branch.wifi_ssid = data.wifi_ssid
    branch.revision += 1
    db.add(
        m.Audit(
            branch_id=bid,
            actor_id=user.id,
            action="branch.attendance_setup",
            resource_id=bid,
        )
    )
    db.add(
        m.Notification(
            user_id=user.id,
            message="Đã cập nhật WiFi chấm công cho chi nhánh " + branch.name,
        )
    )
    return {
        "version": branch.revision,
        "wifi_ssid": branch.wifi_ssid,
        "wifi_bssid": branch.wifi_bssid,
    }


@router.get("/branches/{bid}/attendance-setup/check")
def check_attendance_setup(bid: str, user=Depends(owner), db=Depends(get_db)):
    branch = visible(db, user, bid)
    if not branch.active:
        raise HTTPException(409, "Cơ sở đã ngừng hoạt động.")
    return {
        "api_connected": True,
        "wifi_configured": bool(branch.wifi_ssid),
        "automatic_checkin_enabled": False,
        "message": "Kết nối máy chủ thành công. "
        + ("Đã lưu tên Wi-Fi. " if branch.wifi_ssid else "Chưa lưu tên Wi-Fi. ")
        + "Chưa bật xác thực Wi-Fi/check-in tự động. Không có giờ công nào được tạo.",
    }


@router.patch("/branches/{bid}/status")
def status(bid: str, data: BranchStatus, user=Depends(platform_admin), db=Depends(get_db)):
    if user.role != "admin":
        raise HTTPException(403, "Chỉ quản trị viên được khóa hoặc mở lại cơ sở.")
    branch = db.scalar(
        select(m.Branch)
        .where(m.Branch.id == bid, m.Branch.deleted_at.is_(None))
        .with_for_update()
        .execution_options(populate_existing=True)
    )
    account = db.scalar(
        select(m.User)
        .where(m.User.id == user.id)
        .with_for_update()
        .execution_options(populate_existing=True)
    )
    if not account.active or account.role != "admin":
        raise HTTPException(403, "Quyền quản trị viên đã bị thu hồi.")
    require_live_session(db, user)
    if not branch:
        raise HTTPException(404, "Không tìm thấy cơ sở.")
    svc.expected(branch.revision, data.version)
    branch.active = data.active
    branch.revision += 1
    db.add(
        m.Audit(
            branch_id=bid,
            actor_id=user.id,
            action="branch.status:" + data.reason,
            resource_id=bid,
        )
    )
    return {"ok": True}
