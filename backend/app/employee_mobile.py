"""Branch-private messages and reviewed requests; never automatic payroll writes."""

from base64 import b64decode, b64encode
from binascii import Error as Base64Error
from io import BytesIO
from typing import Literal
from datetime import datetime, timedelta
from hashlib import sha256

from PIL import Image, UnidentifiedImageError
from fastapi import APIRouter, Depends, Header, HTTPException, Query
from pydantic import Field
from sqlalchemy import select, cast, DateTime
from . import models as m, services as svc
from .db import get_db
from .schemas import Schema
from .security import actor, own_employee

router = APIRouter(prefix="/api/v1/mobile")


@router.get("/operations")
def operations(user=Depends(actor), db=Depends(get_db)):
    eligible(db, user)
    rows = []

    def add(key, kind, title, body, created, href, read=True, notification_id=None):
        rows.append(
            dict(
                id=key,
                kind=kind,
                title=title,
                body=body,
                created_at=created,
                href=href,
                read=read,
                notification_id=notification_id,
            )
        )

    for n in db.scalars(
        select(m.Notification)
        .where(m.Notification.user_id == user.id)
        .order_by(m.Notification.created_at.desc())
        .limit(100)
    ):
        add(
            "notice:" + n.id,
            "notification",
            "Thông báo hệ thống",
            n.message,
            n.created_at,
            "/notifications",
            n.read,
            n.id,
        )
    sessions_stmt = select(m.AttendanceSession).where(
        m.AttendanceSession.branch_id == user.branch_id
    )
    if user.role != "owner":
        sessions_stmt = sessions_stmt.where(m.AttendanceSession.user_id == user.id)
    for s in db.scalars(
        sessions_stmt.order_by(m.AttendanceSession.start_at.desc()).limit(100)
    ):
        employee_name = db.get(m.Employee, s.employee_id).name
        add(
            "in:" + s.id,
            "attendance",
            f"{employee_name} · Check-in ca làm việc",
            "Đã ghi nhận vào ca theo giờ server.",
            s.start_at,
            "/employee/history",
        )
        if s.end_at:
            add(
                "out:" + s.id,
                "attendance",
                f"{employee_name} · Check-out ca làm việc"
                if s.status != "abandoned"
                else f"{employee_name} · Kết thúc phiên ngoại lệ",
                "Công cần được quản lý đối chiếu; xem nhật ký để kiểm tra trạng thái.",
                s.end_at,
                "/employee/history",
            )
    requests_stmt = select(m.StaffServiceRequest).where(
        m.StaffServiceRequest.branch_id == user.branch_id
    )
    if user.role != "owner":
        requests_stmt = requests_stmt.where(m.StaffServiceRequest.user_id == user.id)
    labels = {
        "advance": "Tạm ứng lương",
        "salary_review": "Đề nghị điều chỉnh lương",
        "position_review": "Đề nghị thay đổi chức vụ",
        "feedback": "Góp ý / báo lỗi",
        "late_arrival": "Xin đi muộn",
        "early_departure": "Xin về sớm",
        "leave_workplace": "Xin phép ra ngoài",
        "shift_cover": "Nhờ làm thay",
        "shift_rotation": "Xoay ca",
    }
    for r in db.scalars(
        requests_stmt.order_by(m.StaffServiceRequest.created_at.desc()).limit(50)
    ):
        add(
            "request:" + r.id,
            "request",
            labels[r.kind],
            f"{db.get(m.User, r.user_id).name} · {r.status}\n{r.reason}"
            + (
                "\n" + " · ".join(f"{key}: {value}" for key, value in r.details.items())
                if r.details
                else ""
            )
            + (f"\nKết quả: {r.decision_reason}" if r.decision_reason else ""),
            r.created_at,
            "/employee/requests",
        )
    if user.role == "employee":
        emp = own_employee(db, user)
        for r in db.scalars(
            select(m.WorkCorrection)
            .where(
                m.WorkCorrection.branch_id == user.branch_id,
                m.WorkCorrection.employee_id == emp.id,
            )
            .order_by(m.WorkCorrection.created_at.desc())
            .limit(50)
        ):
            add(
                "correction:" + r.id,
                "request",
                "Yêu cầu bổ sung công",
                f"{r.status} · {r.reason}",
                r.created_at,
                "/attendance?tab=requests",
            )
    stmt = (
        select(m.InternalPost, m.InternalRevision, m.InternalPublication)
        .join(
            m.InternalRevision,
            (m.InternalRevision.post_id == m.InternalPost.id)
            & (m.InternalRevision.revision == m.InternalPost.active_revision),
        )
        .join(
            m.InternalPublication,
            m.InternalPublication.revision_id == m.InternalRevision.id,
        )
        .where(
            m.InternalPost.branch_id == user.branch_id,
            m.InternalPost.archived.is_(False),
        )
        .order_by(m.InternalPublication.created_at.desc())
        .limit(50)
    )
    for post, rev, pub in db.execute(stmt):
        add(
            "publication:" + pub.id,
            "publication",
            rev.title,
            rev.body,
            pub.created_at,
            "/internal/policies" if post.kind == "policy" else "/internal/bulletins",
        )
    rows.sort(key=lambda x: (x["created_at"], x["id"]), reverse=True)
    return rows[:200]


@router.get("/wage-history")
def wage_history(user=Depends(actor), db=Depends(get_db)):
    eligible(db, user)
    emp = own_employee(db, user)
    return [
        dict(
            id=r.id,
            effective_day=r.effective_day,
            hourly_vnd=r.hourly_vnd,
            monthly_vnd=r.monthly_vnd,
            reason=r.reason,
        )
        for r in db.scalars(
            select(m.WageRate)
            .where(
                m.WageRate.retired_at.is_(None),
                m.WageRate.branch_id == user.branch_id,
                m.WageRate.employee_id == emp.id,
            )
            .order_by(m.WageRate.effective_day.desc())
        )
    ]


def eligible(db, user):
    if user.role == "admin":
        raise HTTPException(403, "Quản trị nền tảng không tham gia tin nhắn cơ sở.")
    if user.role != "owner":
        emp = own_employee(db, user)
        if not emp.active:
            raise HTTPException(403, "Hồ sơ nhân viên không còn hoạt động.")


def peer_rows(db, user):
    return db.execute(
        select(m.User, m.Employee, m.Department.name)
        .outerjoin(
            m.Employee,
            (m.Employee.user_id == m.User.id)
            & (m.Employee.branch_id == user.branch_id)
            & m.Employee.active.is_(True),
        )
        .outerjoin(m.Department, m.Department.id == m.Employee.department_id)
        .where(
            m.User.active.is_(True),
            m.User.role != "admin",
            (
                m.Employee.id.is_not(None)
                | m.User.id.in_(
                    select(m.BranchOwnership.user_id).where(
                        m.BranchOwnership.branch_id == user.branch_id
                    )
                )
            ),
        )
        .order_by(m.User.name, m.User.id)
    ).all()


def peers(db, user):
    return [account for account, _, _ in peer_rows(db, user)]


@router.get("/peers")
def peer_list(user=Depends(actor), db=Depends(get_db)):
    eligible(db, user)
    return [
        dict(
            id=account.id,
            name=employee.name if employee else account.name,
            employee_id=employee.id if employee else None,
            code=employee.code if employee else None,
            department_id=employee.department_id if employee else None,
            department_name=department_name,
        )
        for account, employee, department_name in peer_rows(db, user)
        if account.id != user.id
    ]


def conversation(db, user, cid):
    eligible(db, user)
    row = db.get(m.StaffConversation, cid)
    if (
        not row
        or row.branch_id != user.branch_id
        or (
            user.id not in row.members
            and (row.direct_key is not None or row.privacy != "public")
        )
    ):
        raise HTTPException(404, "Không tìm thấy cuộc trò chuyện.")
    return row


def conversation_dto(db, row):
    latest = db.scalar(
        select(m.StaffMessage)
        .where(m.StaffMessage.conversation_id == row.id)
        .order_by(m.StaffMessage.created_at.desc(), m.StaffMessage.id.desc())
        .limit(1)
    )
    return dict(
        id=row.id,
        title=row.title,
        members=[dict(id=uid, name=db.get(m.User, uid).name) for uid in row.members],
        group=row.direct_key is None,
        privacy=row.privacy,
        created_by=row.created_by,
        branch_id=row.branch_id,
        avatar_url=row.avatar_url,
        last_message=latest.body if latest else None,
        updated_at=latest.created_at if latest else row.created_at,
        created_at=row.created_at,
        creator_name=db.get(m.User, row.created_by).name,
    )


@router.get("/conversations")
def conversations(page: int = Query(1, ge=1), user=Depends(actor), db=Depends(get_db)):
    eligible(db, user)
    rows = db.scalars(
        select(m.StaffConversation)
        .where(
            m.StaffConversation.branch_id == user.branch_id,
            (
                m.StaffConversation.members.contains([user.id])
                | (
                    (m.StaffConversation.privacy == "public")
                    & m.StaffConversation.direct_key.is_(None)
                )
            ),
        )
        .order_by(m.StaffConversation.created_at.desc(), m.StaffConversation.id)
        .offset((page - 1) * 30)
        .limit(30)
    ).all()
    return [conversation_dto(db, row) for row in rows]


class ConversationCreate(Schema):
    text_limits = {"avatar_url": 100_000}
    members: list[str] = Field(default_factory=list, max_length=49)
    title: str = Field(default="", max_length=120)
    group: bool = False
    privacy: Literal["private", "public"] = "private"
    avatar_url: str | None = Field(default=None, max_length=100_000)


def group_avatar(value):
    if value is None:
        return None
    try:
        prefix, encoded = value.split(",", 1)
        if prefix not in (
            "data:image/jpeg;base64",
            "data:image/png;base64",
            "data:image/webp;base64",
        ):
            raise ValueError()
        with Image.open(
            BytesIO(b64decode(encoded, validate=True)), formats=["JPEG", "PNG", "WEBP"]
        ) as image:
            if image.width * image.height > 1_048_576:
                raise ValueError()
            image.thumbnail((128, 128))
            output = BytesIO()
            image.convert("RGB").save(output, format="JPEG", quality=84)
        return "data:image/jpeg;base64," + b64encode(output.getvalue()).decode("ascii")
    except (
        ValueError,
        OSError,
        Base64Error,
        UnidentifiedImageError,
        Image.DecompressionBombError,
    ):
        raise HTTPException(422, "Ảnh đại diện không hợp lệ.") from None


class GroupSettings(Schema):
    text_limits = {"avatar_url": 100_000}
    privacy: Literal["private", "public"]
    avatar_url: str | None = Field(default=None, max_length=100_000)


@router.patch("/conversations/{cid}")
def update_group(
    cid: str, data: GroupSettings, user=Depends(actor), db=Depends(get_db)
):
    svc.lock_branch(db, user)
    row = conversation(db, user, cid)
    if row.direct_key is not None:
        raise HTTPException(404, "Không tìm thấy nhóm.")
    if row.created_by != user.id:
        raise HTTPException(403, "Chỉ người tạo được chỉnh cài đặt nhóm.")
    row.privacy = data.privacy
    if "avatar_url" in data.model_fields_set:
        row.avatar_url = group_avatar(data.avatar_url)
    svc.audit(db, user, "mobile.conversation.update", row.id)
    return conversation_dto(db, row)


@router.post("/conversations", status_code=201)
def create_conversation(
    data: ConversationCreate, user=Depends(actor), db=Depends(get_db)
):
    svc.lock_branch(db, user)
    eligible(db, user)
    members = sorted(set(data.members) | {user.id})
    allowed = {u.id: u.name for u in peers(db, user)}
    if any(uid not in allowed for uid in members):
        raise HTTPException(422, "Chọn người đang hoạt động trong cùng chi nhánh.")
    if not data.group and len(members) != 2:
        raise HTTPException(422, "Tin nhắn cá nhân cần đúng một người nhận.")
    key = ":".join(members) if not data.group else None
    existing = (
        db.scalar(
            select(m.StaffConversation).where(
                m.StaffConversation.branch_id == user.branch_id,
                m.StaffConversation.direct_key == key,
            )
        )
        if key
        else None
    )
    if existing:
        return conversation_dto(db, existing)
    title = (
        data.title.strip()
        if data.group
        else " · ".join(allowed[uid] for uid in members)
    )
    if not title:
        raise HTTPException(422, "Nhập tên nhóm.")
    row = m.StaffConversation(
        branch_id=user.branch_id,
        title=title[:120],
        members=members,
        direct_key=key,
        created_by=user.id,
        privacy=data.privacy if data.group else "private",
        avatar_url=group_avatar(data.avatar_url) if data.group else None,
    )
    db.add(row)
    db.flush()
    svc.audit(db, user, "mobile.conversation.create", row.id)
    return conversation_dto(db, row)


@router.get("/conversations/{cid}/messages")
def messages(
    cid: str, page: int = Query(1, ge=1), user=Depends(actor), db=Depends(get_db)
):
    conversation(db, user, cid)
    rows = db.scalars(
        select(m.StaffMessage)
        .where(m.StaffMessage.conversation_id == cid)
        .order_by(m.StaffMessage.created_at.desc(), m.StaffMessage.id.desc())
        .offset((page - 1) * 50)
        .limit(50)
    ).all()
    return [
        dict(
            id=x.id,
            sender_id=x.sender_id,
            sender_name=db.get(m.User, x.sender_id).name,
            body=x.body,
            kind=x.kind,
            payload=x.payload,
            created_at=x.created_at,
        )
        for x in reversed(rows)
    ]


class MessageCreate(Schema):
    text_limits = {"content_base64": 940000}
    kind: Literal["text", "image", "document", "poll", "reminder"] = "text"
    content_base64: str | None = Field(default=None, max_length=940000)
    filename: str | None = Field(
        default=None, max_length=160, pattern=r"^[^/\\\x00-\x1f]+$"
    )
    options: list[str] = Field(default_factory=list, max_length=10)
    due_at: datetime | None = None
    body: str = Field(min_length=1, max_length=2000)
    client_key: str = Field(min_length=8, max_length=80)


@router.post("/conversations/{cid}/messages", status_code=201)
def send_message(
    cid: str, data: MessageCreate, user=Depends(actor), db=Depends(get_db)
):
    svc.lock_branch(db, user)
    row = conversation(db, user, cid)
    if not data.body.strip():
        raise HTTPException(422, "Tin nhắn không được để trống.")
    if (
        (data.kind in {"image", "document"} and (data.options or data.due_at))
        or (
            data.kind == "poll"
            and (data.content_base64 or data.filename or data.due_at)
        )
        or (
            data.kind == "reminder"
            and (data.content_base64 or data.filename or data.options)
        )
    ):
        raise HTTPException(422, "Dữ liệu không phù hợp loại tin nhắn.")
    payload, raw = {}, None
    if data.kind in {"image", "document"}:
        from .private_files import decode

        if not data.filename or not data.content_base64:
            raise HTTPException(422, "Chọn tệp đính kèm.")
        raw, mime = decode(data.content_base64, images_only=data.kind == "image")
        payload = {
            "filename": data.filename,
            "mime": mime,
            "size": len(raw),
            "sha256": sha256(raw).hexdigest(),
        }
    elif data.kind == "poll":
        options = [x.strip() for x in data.options]
        if (
            not 2 <= len(options) <= 10
            or any(not x or len(x) > 120 for x in options)
            or len(set(options)) != len(options)
        ):
            raise HTTPException(422, "Nhập 2–10 lựa chọn khác nhau, tối đa120 ký tự.")
        payload = {"options": options, "votes": {}}
    elif data.kind == "reminder":
        if (
            not data.due_at
            or not data.due_at.tzinfo
            or not m.now() < data.due_at <= m.now() + timedelta(days=366)
        ):
            raise HTTPException(
                422, "Chọn giờ nhắc tương lai trong vòng một năm, có múi giờ."
            )
        payload = {"due_at": data.due_at.isoformat()}
    elif data.content_base64 or data.options or data.due_at:
        raise HTTPException(422, "Nội dung không phù hợp loại tin nhắn.")
    existing = db.scalar(
        select(m.StaffMessage).where(
            m.StaffMessage.sender_id == user.id,
            m.StaffMessage.client_key == data.client_key,
        )
    )
    if existing:
        if (
            existing.conversation_id != cid
            or existing.body != data.body.strip()
            or existing.kind != data.kind
            or {k: v for k, v in existing.payload.items() if k != "votes"}
            != {k: v for k, v in payload.items() if k != "votes"}
        ):
            raise HTTPException(409, "Mã chống trùng đã dùng cho nội dung khác.")
        return dict(id=existing.id)
    item = m.StaffMessage(
        conversation_id=cid,
        sender_id=user.id,
        body=data.body.strip(),
        kind=data.kind,
        payload=payload,
        file_data=raw,
        client_key=data.client_key,
    )
    db.add(item)
    db.flush()
    allowed = {u.id for u in peers(db, user)}
    for uid in row.members:
        if uid != user.id and uid in allowed:
            db.add(
                m.Notification(
                    user_id=uid,
                    source_message_id=item.id,
                    message=f"{user.name} đã gửi tin nhắn trong {row.title}. Mở Tin nhắn để xem."[
                        :300
                    ],
                )
            )
    svc.audit(db, user, "mobile.message.send", item.id)
    return dict(id=item.id)


def request_dto(db, row):
    return dict(
        id=row.id,
        name=db.get(m.User, row.user_id).name,
        kind=row.kind,
        amount_vnd=row.amount_vnd,
        details=row.details,
        reason=row.reason,
        status=row.status,
        decision_reason=row.decision_reason,
        version=row.version,
        created_at=row.created_at,
    )


@router.get("/my-requests")
def my_requests(
    kind: str = Query("all", max_length=32),
    status: str = Query("all", max_length=32),
    page: int | None = Query(None, ge=1),
    user=Depends(actor),
    db=Depends(get_db),
):
    eligible(db, user)
    if user.role != "employee":
        raise HTTPException(403, "Danh sách này chỉ dành cho yêu cầu của nhân viên.")
    employee = own_employee(db, user)
    rows = []

    def add(key, kind, title, status, summary, reason, created_at, href):
        rows.append(
            dict(
                id=key,
                kind=kind,
                title=title,
                status=status,
                summary=summary,
                reason=reason,
                created_at=created_at,
                href=href,
            )
        )

    page_size = 30
    offset = (page - 1) * page_size if page else 0
    limit = offset + page_size + 1 if page else 50
    statuses = (
        ("pending", "awaiting_recipient", "awaiting_manager")
        if status == "pending"
        else (status,)
    )

    def matching(stmt, model, source_kind=None):
        if kind != "all":
            if source_kind is None:
                stmt = stmt.where(model.kind == kind)
            elif source_kind != kind:
                return ()
        if status != "all":
            stmt = stmt.where(model.status.in_(statuses))
        return db.scalars(
            stmt.order_by(model.created_at.desc(), model.id.desc()).limit(limit)
        )

    for item in matching(
        select(m.WorkCorrection).where(
            m.WorkCorrection.branch_id == user.branch_id,
            m.WorkCorrection.employee_id == employee.id,
        ),
        m.WorkCorrection,
        "attendance_correction",
    ):
        add(
            "correction:" + item.id,
            "attendance_correction",
            "Bổ sung công",
            item.status,
            f"{item.start_at.isoformat()} → {item.end_at.isoformat()}",
            item.reason,
            item.created_at,
            "/attendance?tab=requests",
        )
    for item in matching(
        select(m.LeaveRequest).where(
            m.LeaveRequest.branch_id == user.branch_id,
            m.LeaveRequest.employee_id == employee.id,
        ),
        m.LeaveRequest,
        "leave",
    ):
        add(
            "leave:" + item.id,
            "leave",
            db.get(m.LeaveType, item.type_id).name,
            item.status,
            f"{item.start_at.isoformat()} → {item.end_at.isoformat()}",
            item.reason,
            item.created_at,
            "/leave",
        )
    for item in matching(
        select(m.Swap).where(
            m.Swap.branch_id == user.branch_id,
            m.Swap.requester_id == employee.id,
        ),
        m.Swap,
        "swap",
    ):
        source = db.get(m.Assignment, item.source_id)
        target = db.get(m.Assignment, item.target_id)
        source_shift = db.get(m.Shift, source.shift_id)
        target_shift = db.get(m.Shift, target.shift_id)
        add(
            "swap:" + item.id,
            "swap",
            "Đổi ca",
            item.status,
            f"{source_shift.label} ↔ {target_shift.label}",
            item.reason,
            item.created_at,
            "/swaps",
        )
    for item in matching(
        select(m.ProfileRequest).where(
            m.ProfileRequest.branch_id == user.branch_id,
            m.ProfileRequest.employee_id == employee.id,
        ),
        m.ProfileRequest,
        "profile",
    ):
        add(
            "profile:" + item.id,
            "profile",
            "Cập nhật hồ sơ",
            item.status,
            item.name,
            item.reason,
            item.created_at,
            "/profiles",
        )
    service_labels = {
        "advance": "Tạm ứng lương",
        "salary_review": "Đề nghị điều chỉnh lương",
        "position_review": "Đề nghị thay đổi chức vụ",
        "feedback": "Góp ý / báo lỗi",
        "late_arrival": "Xin đi muộn",
        "early_departure": "Xin về sớm",
        "leave_workplace": "Xin phép ra ngoài",
        "shift_cover": "Nhờ làm thay",
        "shift_rotation": "Xoay ca",
    }
    for item in matching(
        select(m.StaffServiceRequest).where(
            m.StaffServiceRequest.branch_id == user.branch_id,
            m.StaffServiceRequest.user_id == user.id,
        ),
        m.StaffServiceRequest,
    ):
        summary = (
            " · ".join(str(value) for value in item.details.values())
            if item.details
            else (
                f"{item.amount_vnd:,} đ" if item.amount_vnd else "Đã gửi đến chủ cơ sở"
            )
        )
        add(
            "service:" + item.id,
            item.kind,
            service_labels[item.kind],
            item.status,
            summary,
            item.reason,
            item.created_at,
            "/employee/requests",
        )
    rows.sort(key=lambda item: (item["created_at"], item["id"]), reverse=True)
    if page is None:
        return rows[:200]
    return {
        "items": rows[offset : offset + page_size],
        "has_more": len(rows) > offset + page_size,
    }


@router.get("/requests")
def requests(page: int = Query(1, ge=1), user=Depends(actor), db=Depends(get_db)):
    eligible(db, user)
    stmt = select(m.StaffServiceRequest).where(
        m.StaffServiceRequest.branch_id == user.branch_id
    )
    if user.role != "owner":
        stmt = stmt.where(m.StaffServiceRequest.user_id == user.id)
    return [
        request_dto(db, row)
        for row in db.scalars(
            stmt.order_by(
                m.StaffServiceRequest.created_at.desc(), m.StaffServiceRequest.id
            )
            .offset((page - 1) * 30)
            .limit(30)
        )
    ]


class ServiceRequest(Schema):
    kind: Literal[
        "advance",
        "salary_review",
        "position_review",
        "feedback",
        "late_arrival",
        "early_departure",
        "leave_workplace",
        "shift_cover",
        "shift_rotation",
    ]
    amount_vnd: int | None = Field(default=None, strict=True, ge=1, le=1000000000)
    reason: str = Field(min_length=10, max_length=1000)
    details: dict[str, str] = Field(default_factory=dict)
    client_key: str = Field(min_length=8, max_length=80)


@router.post("/requests", status_code=201)
def create_request(
    data: ServiceRequest,
    user=Depends(actor),
    db=Depends(get_db),
    x_branch_id: str = Header(default=""),
):
    from .workplaces import linked

    if not x_branch_id and linked(db, user):
        raise HTTPException(409, "Hãy chọn lại cơ sở trước khi gửi yêu cầu.")
    svc.lock_branch(db, user)
    eligible(db, user)
    if user.role != "employee":
        raise HTTPException(403, "Chức năng gửi dành cho nhân viên.")
    if len(data.reason.strip()) < 10 or data.kind == "advance" and not data.amount_vnd:
        raise HTTPException(422, "Nhập lý do đủ 10 ký tự và số tiền khi tạm ứng.")
    detail_keys = {
        "late_arrival": {"day", "time"},
        "early_departure": {"day", "time"},
        "leave_workplace": {"day", "start_time", "end_time"},
        "shift_cover": {"day", "shift", "colleague"},
        "shift_rotation": {"day", "shift"},
        "position_review": {"position"},
    }
    required_detail_keys = {
        "late_arrival": {"day", "time"},
        "early_departure": {"day", "time"},
        "leave_workplace": {"day", "start_time", "end_time"},
        "shift_cover": {"day", "shift"},
        "shift_rotation": {"day", "shift"},
        "position_review": {"position"},
    }
    if data.kind in detail_keys:
        allowed = detail_keys[data.kind]
        if set(data.details) - allowed or not required_detail_keys[data.kind].issubset(
            data.details
        ):
            raise HTTPException(422, "Thiếu hoặc thừa thông tin cho loại yêu cầu.")
        if any(
            not value.strip() or len(value) > 120 for value in data.details.values()
        ):
            raise HTTPException(422, "Thông tin yêu cầu không hợp lệ.")
        try:
            from datetime import date, time

            if "day" in data.details:
                date.fromisoformat(data.details["day"])
            if "time" in data.details:
                time.fromisoformat(data.details["time"])
            if "start_time" in data.details:
                start_time = time.fromisoformat(data.details["start_time"])
                end_time = time.fromisoformat(data.details["end_time"])
                if end_time <= start_time:
                    raise ValueError
        except ValueError as exc:
            raise HTTPException(422, "Ngày hoặc giờ yêu cầu không hợp lệ.") from exc
    elif data.details:
        raise HTTPException(422, "Loại yêu cầu này không nhận thông tin lịch.")
    old = db.scalar(
        select(m.StaffServiceRequest).where(
            m.StaffServiceRequest.user_id == user.id,
            m.StaffServiceRequest.client_key == data.client_key,
        )
    )
    if old:
        if (old.kind, old.reason, old.amount_vnd, old.details) != (
            data.kind,
            data.reason.strip(),
            data.amount_vnd,
            data.details,
        ):
            raise HTTPException(409, "Mã chống trùng đã dùng cho yêu cầu khác.")
        return request_dto(db, old)
    row = m.StaffServiceRequest(
        branch_id=user.branch_id, user_id=user.id, **data.model_dump()
    )
    row.reason = row.reason.strip()
    db.add(row)
    db.flush()
    for uid in db.scalars(
        select(m.BranchOwnership.user_id).where(
            m.BranchOwnership.branch_id == user.branch_id
        )
    ):
        db.add(
            m.Notification(
                user_id=uid,
                event_key=f"employee-request:{row.id}:{uid}",
                message=f"{user.name} gửi yêu cầu nhân viên mới. Mở Tiện ích nhân viên để xử lý."[
                    :300
                ],
            )
        )
    svc.audit(db, user, "mobile.request.create", row.id)
    return request_dto(db, row)


class RequestDecision(Schema):
    action: Literal["approve", "reject", "cancel"]
    version: int = Field(ge=1)
    reason: str = Field(min_length=10, max_length=1000)


@router.post("/requests/{rid}/decision")
def decide(rid: str, data: RequestDecision, user=Depends(actor), db=Depends(get_db)):
    svc.lock_branch(db, user)
    eligible(db, user)
    row = svc.scoped(db, m.StaffServiceRequest, rid, user.branch_id)
    if data.action == "cancel":
        if row.user_id != user.id:
            raise HTTPException(404, "Không tìm thấy yêu cầu.")
    elif user.role != "owner" or row.user_id == user.id:
        raise HTTPException(403, "Chỉ chủ cơ sở được xử lý yêu cầu của nhân viên khác.")
    svc.expected(row.version, data.version)
    if row.status != "pending":
        raise HTTPException(409, "Yêu cầu đã được xử lý.")
    row.status = {"approve": "approved", "reject": "rejected", "cancel": "cancelled"}[
        data.action
    ]
    row.decision_reason = data.reason
    row.decided_by = user.id
    row.version += 1
    outcome = {"approve": "được duyệt", "reject": "bị từ chối", "cancel": "được hủy"}[
        data.action
    ]
    db.add(
        m.Notification(
            user_id=row.user_id,
            message=f"Yêu cầu nhân viên của bạn đã {outcome} bởi {user.name[:80]}. Mở Trung tâm yêu cầu để xem chi tiết.",
        )
    )
    svc.audit(db, user, "mobile.request." + data.action, row.id)
    return request_dto(db, row)


@router.get("/message-unread")
def message_unread(user=Depends(actor), db=Depends(get_db)):
    from sqlalchemy import func

    eligible(db, user)
    seen = (
        select(m.StaffMessageRead.message_id)
        .where(
            m.StaffMessageRead.user_id == user.id,
            m.StaffMessageRead.message_id == m.StaffMessage.id,
        )
        .exists()
    )
    chat = (
        db.scalar(
            select(func.count())
            .select_from(m.StaffMessage)
            .join(
                m.StaffConversation,
                m.StaffConversation.id == m.StaffMessage.conversation_id,
            )
            .where(
                m.StaffConversation.branch_id == user.branch_id,
                m.StaffMessage.sender_id != user.id,
                ~seen,
                (
                    m.StaffConversation.members.contains([user.id])
                    | (
                        (m.StaffConversation.privacy == "public")
                        & m.StaffConversation.direct_key.is_(None)
                    )
                ),
            )
        )
        or 0
    )
    operations_count = (
        db.scalar(
            select(func.count())
            .select_from(m.Notification)
            .where(
                m.Notification.user_id == user.id,
                m.Notification.read.is_(False),
                m.Notification.source_message_id.is_(None),
            )
        )
        or 0
    )
    return {
        "chat": chat,
        "operations": operations_count,
        "total": chat + operations_count,
    }


class MessagesRead(Schema):
    message_ids: list[str] = Field(min_length=1, max_length=50)


@router.post("/conversations/{cid}/read")
def read_messages(
    cid: str, data: MessagesRead, user=Depends(actor), db=Depends(get_db)
):
    from sqlalchemy.dialects.postgresql import insert

    conversation(db, user, cid)
    ids = set(data.message_ids)
    rows = list(
        db.scalars(
            select(m.StaffMessage).where(
                m.StaffMessage.conversation_id == cid, m.StaffMessage.id.in_(ids)
            )
        )
    )
    if len(rows) != len(ids):
        raise HTTPException(422, "Tin nhắn không thuộc cuộc trò chuyện.")
    values = [
        {"user_id": user.id, "message_id": row.id}
        for row in rows
        if row.sender_id != user.id
    ]
    if values:
        db.execute(insert(m.StaffMessageRead).values(values).on_conflict_do_nothing())
    from sqlalchemy import update

    db.execute(
        update(m.Notification)
        .where(
            m.Notification.user_id == user.id, m.Notification.source_message_id.in_(ids)
        )
        .values(read=True)
    )
    return {"ok": True}


@router.get("/conversations/{cid}/messages/{mid}/file")
def message_file(cid: str, mid: str, user=Depends(actor), db=Depends(get_db)):
    conversation(db, user, cid)
    row = db.get(m.StaffMessage, mid)
    if not row or row.conversation_id != cid or row.file_data is None:
        raise HTTPException(404, "Không tìm thấy tệp.")
    return {"content_base64": b64encode(row.file_data).decode(), **row.payload}


class Vote(Schema):
    option: int = Field(ge=0, le=9)


@router.put("/conversations/{cid}/messages/{mid}/vote")
def vote(cid: str, mid: str, data: Vote, user=Depends(actor), db=Depends(get_db)):
    svc.lock_branch(db, user)
    conversation(db, user, cid)
    row = db.scalar(
        select(m.StaffMessage).where(m.StaffMessage.id == mid).with_for_update()
    )
    if not row or row.conversation_id != cid or row.kind != "poll":
        raise HTTPException(404, "Không tìm thấy bình chọn.")
    if data.option >= len(row.payload["options"]):
        raise HTTPException(422, "Lựa chọn không hợp lệ.")
    row.payload = {
        **row.payload,
        "votes": {**row.payload.get("votes", {}), user.id: data.option},
    }
    return {"id": row.id, "payload": row.payload}


def run_chat_reminders():
    from .db import SessionLocal

    with SessionLocal.begin() as db:
        rows = db.scalars(
            select(m.StaffMessage)
            .where(
                m.StaffMessage.kind == "reminder",
                m.StaffMessage.reminder_sent.is_(False),
                cast(m.StaffMessage.payload["due_at"].astext, DateTime(timezone=True))
                <= m.now(),
            )
            .with_for_update(skip_locked=True)
            .limit(100)
        ).all()
        for row in rows:
            if datetime.fromisoformat(row.payload["due_at"]) > m.now():
                continue
            group = db.get(m.StaffConversation, row.conversation_id)
            accounts = db.scalars(
                select(m.User).where(
                    m.User.id.in_(group.members), m.User.active.is_(True)
                )
            ).all()
            allowed_ids = {
                u.id
                for u in peers(db, type("Scope", (), {"branch_id": group.branch_id})())
            }
            for account in accounts:
                if account.id in allowed_ids:
                    db.add(
                        m.Notification(
                            user_id=account.id,
                            source_message_id=row.id,
                            event_key="chat-reminder:" + row.id + ":" + account.id,
                            message=("Nhắc hẹn · " + group.title + ": " + row.body)[
                                :300
                            ],
                        )
                    )
            row.reminder_sent = True
