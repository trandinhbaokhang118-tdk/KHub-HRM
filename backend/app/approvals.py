"""Read-only approval inbox; domain endpoints retain decision authority."""

from typing import Literal
from datetime import date, datetime, time, timedelta
from zoneinfo import ZoneInfo

from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy import (
    DateTime,
    String,
    case,
    cast,
    func,
    literal,
    null,
    or_,
    exists,
    select,
    union_all,
)
from sqlalchemy.orm import aliased

from . import models as m
from .db import get_db
from .security import manager

router = APIRouter(prefix="/api/v1")


def approval_rows(db, user):
    from .authorization import employee_condition
    from .approval_workflows import actionable_condition

    employee = aliased(m.Employee)
    recipient = aliased(m.Employee)
    source, target = aliased(m.Assignment), aliased(m.Assignment)
    source_shift, target_shift = aliased(m.Shift), aliased(m.Shift)
    empty_text = cast(null(), String)
    empty_date = cast(null(), DateTime(timezone=True))

    def interval_request(model, kind, label):
        query = select(
            model.id.label("id"),
            literal(kind).label("kind"),
            employee.name.label("name"),
            empty_text.label("recipient_name"),
            label.label("label"),
            model.start_at,
            model.end_at,
            empty_text.label("target_label"),
            empty_date.label("target_start_at"),
            empty_date.label("target_end_at"),
            model.reason,
            model.version,
            model.created_at,
            model.status.label("status"),
        ).join(employee, employee.id == model.employee_id)
        if kind == "leave":
            query = query.join(m.LeaveType, m.LeaveType.id == model.type_id)
        return query.where(
            model.branch_id == user.branch_id,
            model.status.in_(["pending", "approved", "rejected", "cancelled"]),
            employee.user_id.is_distinct_from(user.id),
            or_(model.status != "pending", actionable_condition(kind, model.id, user)),
            employee_condition(
                db,
                model.employee_id,
                "leave.review" if kind == "leave" else "attendance.review",
                include_own=False,
            ),
        )

    leave = interval_request(m.LeaveRequest, "leave", m.LeaveType.name)
    work = interval_request(
        m.WorkCorrection,
        "attendance",
        literal("Bổ sung công")
        + case(
            (
                m.WorkCorrection.details["overtime_requested"].as_boolean(),
                " · Đề nghị tăng ca",
            ),
            else_="",
        )
        + case(
            (m.WorkCorrection.details["forgot_in"].as_boolean(), " · Quên check-in"),
            else_="",
        )
        + case(
            (m.WorkCorrection.details["forgot_out"].as_boolean(), " · Quên check-out"),
            else_="",
        ),
    )
    swap = (
        select(
            m.Swap.id.label("id"),
            literal("swap").label("kind"),
            employee.name.label("name"),
            recipient.name.label("recipient_name"),
            source_shift.label.label("label"),
            source_shift.start_at,
            source_shift.end_at,
            target_shift.label.label("target_label"),
            target_shift.start_at.label("target_start_at"),
            target_shift.end_at.label("target_end_at"),
            m.Swap.reason,
            m.Swap.version,
            m.Swap.created_at,
            case(
                (m.Swap.status == "awaiting_manager", "pending"), else_=m.Swap.status
            ).label("status"),
        )
        .join(employee, employee.id == m.Swap.requester_id)
        .join(recipient, recipient.id == m.Swap.recipient_id)
        .join(source, source.id == m.Swap.source_id)
        .join(target, target.id == m.Swap.target_id)
        .join(source_shift, source_shift.id == source.shift_id)
        .join(target_shift, target_shift.id == target.shift_id)
        .where(
            m.Swap.branch_id == user.branch_id,
            m.Swap.status.in_(
                ["awaiting_manager", "approved", "rejected", "cancelled"]
            ),
            or_(
                m.Swap.status != "awaiting_manager",
                actionable_condition("swap", m.Swap.id, user),
            ),
            employee.user_id.is_distinct_from(user.id),
            recipient.user_id.is_distinct_from(user.id),
            employee_condition(
                db, m.Swap.requester_id, "swaps.review", include_own=False
            ),
            employee_condition(
                db, m.Swap.recipient_id, "swaps.review", include_own=False
            ),
        )
    )

    def simple_request(model, kind, status, label, start, end, capability):
        return (
            select(
                model.id.label("id"),
                literal(kind).label("kind"),
                employee.name.label("name"),
                empty_text.label("recipient_name"),
                label.label("label"),
                start.label("start_at"),
                end.label("end_at"),
                empty_text.label("target_label"),
                empty_date.label("target_start_at"),
                empty_date.label("target_end_at"),
                model.reason.label("reason")
                if kind == "profile"
                else model.description.label("reason"),
                model.version,
                model.created_at,
                status.label("status"),
            )
            .join(employee, employee.id == model.employee_id)
            .where(
                model.branch_id == user.branch_id,
                status.in_(["pending", "approved", "rejected", "cancelled"]),
                employee.user_id.is_distinct_from(user.id),
                employee_condition(
                    db, model.employee_id, capability, include_own=False
                ),
                or_(status != "pending", actionable_condition(kind, model.id, user)),
            )
        )

    profile = simple_request(
        m.ProfileRequest,
        "profile",
        m.ProfileRequest.status,
        case(
            (
                m.ProfileRequest.basic_changes.is_not(None),
                literal("Cập nhật thông tin cá nhân: ") + m.ProfileRequest.name,
            ),
            else_=literal("Đề nghị đổi tên: ") + m.ProfileRequest.name,
        ),
        m.ProfileRequest.created_at,
        m.ProfileRequest.created_at,
        "employees.write",
    )
    task = simple_request(
        m.StaffTask,
        "task",
        case(
            (m.StaffTask.status == "submitted", "pending"),
            (m.StaffTask.status == "completed", "approved"),
            (m.StaffTask.status == "cancelled", "cancelled"),
            (
                (m.StaffTask.status == "assigned")
                & exists(
                    select(m.StaffTaskEvent.id).where(
                        m.StaffTaskEvent.task_id == m.StaffTask.id,
                        m.StaffTaskEvent.version == m.StaffTask.version,
                        m.StaffTaskEvent.action == "return",
                    )
                ),
                "rejected",
            ),
        ),
        m.StaffTask.title,
        m.StaffTask.created_at,
        m.StaffTask.due_at,
        "tasks.review",
    )
    queries = [leave, work, swap, profile, task]
    # Match the owner-only authority of mobile/requests/{rid}/decision.
    if user.role == "owner":
        request = m.StaffServiceRequest
        categories = {
            "early_departure": "early",
            "late_arrival": "late",
            "shift_cover": "cover",
            "shift_rotation": "rotate",
            "leave_workplace": "outside",
            "advance": "advance",
            "salary_review": "salary",
            "position_review": "position",
        }
        outside = request.kind == "leave_workplace"
        shift = request.kind.in_(["shift_cover", "shift_rotation"])
        profile_change = request.kind.in_(["advance", "salary_review", "position_review"])

        def requested_at(key):
            requested_time = case(
                (shift, "00:00"),
                (outside, request.details[key].astext),
                else_=request.details["time"].astext,
            )
            return case(
                (profile_change, request.created_at),
                else_=func.timezone(
                    "Asia/Ho_Chi_Minh",
                    cast(
                        request.details["day"].astext + " " + requested_time,
                        DateTime(timezone=False),
                    ),
                ),
            )

        amount = func.replace(func.to_char(request.amount_vnd, "FM9,999,999,999"), ",", ".") + " đ"
        queries.append(
            select(
                request.id,
                case(categories, value=request.kind),
                m.User.name,
                request.details["colleague"].astext,
                case(
                    (shift, request.details["shift"].astext),
                    (outside, "Xin ra ngoài trong ca"),
                    (request.kind == "advance", amount),
                    (request.kind == "salary_review", func.coalesce(amount, "Điều chỉnh lương")),
                    (request.kind == "position_review", request.details["position"].astext),
                    (request.kind == "late_arrival", "Xin đi muộn"),
                    else_="Xin về sớm",
                ),
                requested_at("start_time"),
                requested_at("end_time"),
                empty_text,
                empty_date,
                empty_date,
                request.reason,
                request.version,
                request.created_at,
                request.status,
            )
            .join(m.User, m.User.id == request.user_id)
            .where(
                request.branch_id == user.branch_id,
                request.user_id != user.id,
                request.kind.in_(list(categories)),
            )
        )
    return union_all(*queries).subquery()


@router.get("/approvals")
def inbox(
    kind: Literal["all", "early", "late", "cover", "rotate", "outside", "advance", "salary", "position", "leave", "attendance", "swap", "profile", "task"] = "all",
    page: int = Query(1, ge=1),
    category: Literal[
        "all",
        "early",
        "late",
        "cover",
        "rotate",
        "outside",
        "advance",
        "salary",
        "position",
        "leave_day",
        "leave_shift",
        "maternity",
        "attendance",
        "swap",
        "profile",
        "task",
    ] = "all",
    status: Literal["pending", "approved", "rejected", "cancelled", "all"] = "pending",
    q: str = Query("", max_length=120),
    page_size: int = Query(30, ge=1, le=100),
    correction_id: str | None = Query(None, max_length=64),
    date_from: date | None = None,
    date_to: date | None = None,
    user=Depends(manager),
    db=Depends(get_db),
):
    if date_from and date_to and date_from > date_to:
        raise HTTPException(422, "Ngày bắt đầu không được sau ngày kết thúc.")
    source = approval_rows(db, user)
    category_column = case(
        ((source.c.kind == "leave") & source.c.label.ilike("%thai sản%"), "maternity"),
        ((source.c.kind == "leave") & source.c.label.ilike("%nghỉ ca%"), "leave_shift"),
        (source.c.kind == "leave", "leave_day"),
        else_=source.c.kind,
    ).label("category")
    rows = select(source, category_column).subquery()
    counts = {"leave": 0, "attendance": 0, "swap": 0, "profile": 0, "task": 0}
    pending = rows.c.status == "pending"
    counts.update(
        dict(
            db.execute(
                select(rows.c.kind, func.count()).where(pending).group_by(rows.c.kind)
            ).all()
        )
    )
    query = select(rows)
    if correction_id:
        query = query.where(rows.c.kind == "attendance", rows.c.id == correction_id)
    if status != "all":
        query = query.where(rows.c.status == status)
    if kind != "all":
        query = query.where(rows.c.kind == kind)
    category_counts = dict(
        db.execute(
            select(rows.c.category, func.count())
            .where(pending)
            .group_by(rows.c.category)
        ).all()
    )
    if category != "all":
        query = query.where(rows.c.category == category)
    if q.strip():
        query = query.where(
            rows.c.name.ilike(
                "%"
                + q.strip()
                .replace("\\", "\\\\")
                .replace("%", "\\%")
                .replace("_", "\\_")
                + "%",
                escape="\\",
            )
        )
    if date_from:
        query = query.where(
            rows.c.created_at
            >= datetime.combine(date_from, time.min, ZoneInfo("Asia/Ho_Chi_Minh"))
        )
    if date_to:
        query = query.where(
            rows.c.created_at
            < datetime.combine(
                date_to + timedelta(days=1), time.min, ZoneInfo("Asia/Ho_Chi_Minh")
            )
        )
    total = db.scalar(select(func.count()).select_from(query.subquery()))
    items = (
        db.execute(
            query.order_by(rows.c.created_at, rows.c.kind, rows.c.id)
            .offset((page - 1) * page_size)
            .limit(page_size)
        )
        .mappings()
        .all()
    )
    from .approval_workflows import MODELS, progress

    enriched = [
        {
            **dict(item),
            "workflow": progress(
                db, item["kind"], db.get(MODELS[item["kind"]], item["id"])
            )
            if item["status"] == "pending" and item["kind"] in MODELS
            else None,
        }
        for item in items
    ]
    return {
        "items": enriched,
        "total": total,
        "counts": counts,
        "category_counts": category_counts,
        "page": page,
        "page_size": page_size,
    }
