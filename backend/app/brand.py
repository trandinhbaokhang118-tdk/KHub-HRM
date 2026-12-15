"""Owner history and referral credits, scoped to owned branches."""

from datetime import datetime, timedelta, timezone
from secrets import token_hex

from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy import select, func

from . import models as m, services as svc
from .db import get_db
from .security import owner
from .subscription_payments import add_months, branch_scope, settings, order_dto

router = APIRouter(prefix="/api/v1/brand")
VN = timezone(timedelta(hours=7))


def referrer(db, code):
    row = db.execute(
        select(m.Branch.id, m.User.id)
        .join(m.BranchOwnership, m.BranchOwnership.branch_id == m.Branch.id)
        .join(m.User, m.User.id == m.BranchOwnership.user_id)
        .where(
            m.Branch.referral_code == code,
            m.Branch.active,
            m.User.active,
            m.User.role == "owner",
        )
    ).first()
    if not row:
        raise HTTPException(422, "Mã giới thiệu không hợp lệ hoặc đã ngừng sử dụng.")
    return row


def credits(db, bid, owner_id):
    return db.scalars(
        select(m.Referral).where(
            m.Referral.branch_id == bid,
            m.Referral.owner_id == owner_id,
            m.Referral.earned_at.is_not(None),
            m.Referral.applied_at.is_(None),
        )
    ).all()


def earn(db, item, now):
    referral = db.scalar(
        select(m.Referral)
        .where(m.Referral.customer_id == item.created_by)
        .with_for_update()
    )
    if not referral or referral.earned_at or referral.branch_id == item.branch_id:
        return
    bid = referral.branch_id
    db.scalar(select(m.Branch).where(m.Branch.id == bid).with_for_update())
    if not db.scalar(
        select(m.BranchOwnership.user_id).where(
            m.BranchOwnership.branch_id == bid,
            m.BranchOwnership.user_id == referral.owner_id,
        )
    ):
        return
    referral.earned_at = now
    grant = db.get(m.BranchSubscription, (bid, "production"))
    if grant and grant.expires_at > now:
        grant.expires_at = add_months(grant.expires_at, 3)
        access = db.get(m.PayrollAccess, bid)
        if access:
            access.expires_at = grant.expires_at
        else:
            db.add(
                m.PayrollAccess(
                    branch_id=bid,
                    plan_name=grant.plan_code.upper(),
                    expires_at=grant.expires_at,
                )
            )
        referral.applied_at = now
    db.add(
        m.Audit(
            branch_id=bid,
            actor_id=referral.owner_id,
            action="referral.reward",
            resource_id=bid,
        )
    )
    db.add(
        m.Notification(
            user_id=referral.owner_id,
            message="Giới thiệu thành công! KHub đã cộng 3 tháng."
            if referral.applied_at
            else "Bạn đã tích lũy 3 tháng KHub cho lần mua gói tiếp theo.",
        )
    )


@router.get("/referrals")
def referrals(user=Depends(owner), db=Depends(get_db)):
    branch = branch_scope(db, user, user.branch_id)
    if not branch.referral_code:
        branch = branch_scope(db, user, user.branch_id, lock=True)
        if not branch.referral_code:
            branch.referral_code = token_hex(5).upper()
            db.flush()
    rows = db.scalars(
        select(m.Referral)
        .where(m.Referral.branch_id == branch.id, m.Referral.owner_id == user.id)
        .order_by(m.Referral.created_at.desc())
    )
    return dict(
        code=branch.referral_code,
        branch=branch.name,
        items=[
            dict(created=r.created_at, earned=r.earned_at, applied=r.applied_at)
            for r in rows
        ],
    )


@router.post("/orders/{oid}/cancel")
def cancel(oid: str, user=Depends(owner), db=Depends(get_db)):
    branch_scope(db, user, user.branch_id, lock=True)
    item = db.get(m.SubscriptionOrder, oid, with_for_update=True)
    if not item or item.branch_id != user.branch_id or item.created_by != user.id:
        raise HTTPException(404, "Không tìm thấy đơn.")
    if item.status != "pending" or item.cancelled_at or item.expires_at <= m.now():
        raise HTTPException(409, "Đơn không còn chờ thanh toán.")
    item.cancelled_at = m.now()
    item.expires_at = item.cancelled_at
    svc.audit(db, user, "subscription.order.cancel", oid)
    return dict(ok=True)


def owned(user):
    return select(m.BranchOwnership.branch_id).where(
        m.BranchOwnership.user_id == user.id
    )


def page_rows(db, stmt, model, page, size):
    total = db.scalar(select(func.count()).select_from(stmt.subquery()))
    return total, db.execute(
        stmt.order_by(model.created_at.desc(), model.id.desc())
        .offset((page - 1) * size)
        .limit(size)
    )


@router.get("/orders")
def orders(
    branch: str = "",
    invoice: str = "",
    page: int = Query(1, ge=1),
    size: int = Query(20, ge=1, le=100),
    user=Depends(owner),
    db=Depends(get_db),
):
    o = m.SubscriptionOrder
    stmt = (
        select(o, m.Branch.name, m.User.name, m.User.login)
        .join(m.Branch, m.Branch.id == o.branch_id)
        .join(m.User, m.User.id == o.created_by)
        .where(
            o.branch_id.in_(owned(user)),
            o.environment == settings()[0],
            o.id.icontains(invoice, autoescape=True),
            m.Branch.name.icontains(branch, autoescape=True)
            | o.branch_id.icontains(branch, autoescape=True),
        )
    )
    total, rows = page_rows(db, stmt, o, page, size)
    return dict(
        total=total,
        items=[
            dict(**order_dto(i), branch=b, contact=n, login=login)
            for i, b, n, login in rows
        ],
    )


@router.get("/activity")
def activity(
    branch: str = "",
    month: str = "",
    role: str = "",
    action: str = "",
    page: int = Query(1, ge=1),
    size: int = Query(20, ge=1, le=100),
    user=Depends(owner),
    db=Depends(get_db),
):
    a = m.Audit
    stmt = (
        select(a, m.Branch.name, m.User.name, m.User.role)
        .join(m.User, m.User.id == a.actor_id)
        .join(m.Branch, m.Branch.id == a.branch_id)
        .where(a.branch_id.in_(owned(user)))
    )
    if branch:
        stmt = stmt.where(a.branch_id == branch)
    if month:
        try:
            start = datetime.strptime(month, "%Y-%m").replace(tzinfo=VN)
            end = add_months(start, 1)
        except ValueError:
            raise HTTPException(422, "Tháng không hợp lệ.") from None
        stmt = stmt.where(a.created_at >= start, a.created_at < end)
    if role:
        stmt = stmt.where(m.User.role == role)
    action_code = func.split_part(a.action, ":", 1)
    actions = db.scalars(
        select(action_code)
        .where(a.branch_id.in_(owned(user)))
        .distinct()
        .order_by(action_code)
    ).all()
    if action:
        stmt = stmt.where(action_code == action)
    total, rows = page_rows(db, stmt, a, page, size)
    return dict(
        total=total,
        actions=actions,
        items=[
            dict(
                id=i.id,
                branch=b,
                actor=n,
                role=r,
                action=i.action.partition(":")[0],
                resource=i.resource_id,
                created_at=i.created_at,
            )
            for i, b, n, r in rows
        ],
    )
