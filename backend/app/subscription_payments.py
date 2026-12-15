"""SePay checkout and VietQR; authenticated payment events grant access."""

import base64
import calendar
import hashlib
import hmac
import json
import os
import re
from datetime import datetime, timedelta
from decimal import Decimal, InvalidOperation
from typing import Literal
from urllib.parse import urlencode
from uuid import uuid4
from zoneinfo import ZoneInfo

from fastapi import APIRouter, Depends, Header, HTTPException, Request
from sqlalchemy import func, select

from . import models as m, services as svc
from .config import ORIGIN
from .db import get_db
from .schemas import Schema
from .security import owner

router = APIRouter(prefix="/api/v1")
PLANS = {
    "kh4": ("KH4", 4, 80000),
    "kh10": ("KH10", 10, 150000),
    "kh20": ("KH20", 20, 200000),
    "kh30": ("KH30", 30, 250000),
    "kh50": ("KH50", 50, 350000),
    "khmax": ("KH MAX", None, 550000),
}
FREE_EMPLOYEE_LIMIT = 1
TRANSFER_REFERENCE = re.compile(r"(?<![A-Z0-9])KH[0-9A-F]{32}(?![A-Z0-9])")


def active_employee_count(db, branch_id):
    return db.scalar(
        select(func.count())
        .select_from(m.Employee)
        .where(m.Employee.branch_id == branch_id, m.Employee.active)
    )


def check_employee_capacity(db, branch, user):
    # Callers already hold the same branch lock used by payment confirmation.
    grant = db.get(m.BranchSubscription, (branch.id, "production"))
    plan = PLANS.get(grant.plan_code) if grant and grant.expires_at > m.now() else None
    name, limit = (plan[0], plan[1]) if plan else ("Gói miễn phí", FREE_EMPLOYEE_LIMIT)
    if limit is None:
        return
    count = active_employee_count(db, branch.id)
    if count >= limit:
        can_upgrade = (
            user.role == "owner"
            and db.scalar(
                select(m.BranchOwnership.branch_id).where(
                    m.BranchOwnership.branch_id == branch.id,
                    m.BranchOwnership.user_id == user.id,
                )
            )
            is not None
        )
        raise HTTPException(
            409,
            {
                "code": "EMPLOYEE_LIMIT_REACHED",
                "message": f"Gói hiện tại cho phép tối đa {limit} nhân viên đang hoạt động.",
                "employee_limit": {
                    "branch_id": branch.id,
                    "branch_name": branch.name,
                    "plan_name": name,
                    "limit": limit,
                    "used": count,
                    "can_upgrade": can_upgrade,
                },
            },
        )


SIGNED_FIELDS = (
    "order_amount",
    "merchant",
    "currency",
    "operation",
    "order_description",
    "order_invoice_number",
    "customer_id",
    "payment_method",
    "success_url",
    "error_url",
    "cancel_url",
)


def settings():
    environment = os.getenv("SEPAY_ENVIRONMENT", "sandbox")
    enabled = os.getenv("SEPAY_PAYMENTS_ENABLED", "false") == "true"
    merchant = os.getenv("SEPAY_MERCHANT_ID", "")
    secret = os.getenv("SEPAY_MERCHANT_SECRET_KEY", "")
    ipn_secret = os.getenv("SEPAY_IPN_SECRET_KEY", "")
    ready = bool(
        enabled
        and environment in {"sandbox", "production"}
        and merchant
        and secret
        and len(ipn_secret) >= 32
    )
    methods = ["BANK_TRANSFER"]
    if os.getenv("SEPAY_CARD_ENABLED", "false") == "true":
        methods.append("CARD")
    return environment, merchant, secret, ipn_secret, ready, methods


def bank_qr_settings():
    bank = os.getenv("SEPAY_QR_BANK", "").strip()
    account = os.getenv("SEPAY_QR_ACCOUNT", "").strip()
    secret = os.getenv("SEPAY_BANK_WEBHOOK_SECRET", "")
    if (
        re.fullmatch(r"[A-Za-z0-9]{2,32}", bank)
        and re.fullmatch(r"[A-Za-z0-9]{4,34}", account)
        and len(secret) >= 32
        and secret != os.getenv("SEPAY_IPN_SECRET_KEY")
    ):
        return bank, account, secret
    return None


def sign(fields, secret):
    message = ",".join(
        f"{key}={fields[key]}"
        for key in SIGNED_FIELDS
        if fields.get(key) not in (None, "", "0", 0)
    )
    return base64.b64encode(
        hmac.new(secret.encode(), message.encode(), hashlib.sha256).digest()
    ).decode()


def add_months(value, months):
    local = value.astimezone(ZoneInfo("Asia/Ho_Chi_Minh"))
    month = local.month - 1 + months
    year, month = local.year + month // 12, month % 12 + 1
    return local.replace(
        year=year, month=month, day=min(local.day, calendar.monthrange(year, month)[1])
    ).astimezone(value.tzinfo)


def branch_scope(db, user, bid, lock=False):
    # Scope and current authority are checked again after the branch lock.
    if bid != user.branch_id:
        raise HTTPException(404, "Chọn đúng cơ sở trước khi thanh toán.")
    if lock:
        branch = svc.lock_branch(db, user)
    else:
        branch = db.get(m.Branch, bid)
    if not branch or not db.scalar(
        select(m.BranchOwnership.branch_id).where(
            m.BranchOwnership.branch_id == bid, m.BranchOwnership.user_id == user.id
        )
    ):
        raise HTTPException(404, "Không tìm thấy cơ sở.")
    return branch


def order_dto(item):
    environment, merchant, _, _, ready, _ = settings()
    qr_config = bank_qr_settings()
    bank_transfer = None
    if (
        ready
        and qr_config
        and item.environment == environment == "production"
        and item.merchant_id == merchant
        and item.method == "BANK_TRANSFER"
        and item.status == "pending"
        and item.expires_at > m.now()
    ):
        bank, account, _ = qr_config
        reference = item.id.upper()
        query = urlencode(
            dict(
                acc=account,
                bank=bank,
                amount=item.amount_vnd,
                des=reference,
                template="qronly",
            )
        )
        bank_transfer = dict(
            bank=bank,
            account=account,
            reference=reference,
            qr_url=f"https://vietqr.app/img?{query}",
        )
    return dict(
        id=item.id,
        branch_id=item.branch_id,
        plan_code=item.plan_code,
        plan_name=item.plan_name,
        months=item.months,
        amount_vnd=item.amount_vnd,
        status="cancelled"
        if item.cancelled_at and item.status == "pending"
        else item.status,
        method=item.method,
        environment=item.environment,
        created_at=item.created_at,
        paid_at=item.paid_at,
        expires_at=item.expires_at,
        service_expires_at=item.service_expires_at,
        bank_transfer=bank_transfer,
    )


@router.get("/branches/{bid}/subscription")
def subscription(bid: str, user=Depends(owner), db=Depends(get_db)):
    branch_scope(db, user, bid)
    environment, _, _, _, ready, methods = settings()
    grant = db.get(m.BranchSubscription, (bid, environment))
    return dict(
        ready=ready,
        environment=environment,
        methods=methods,
        current=dict(
            plan_code=grant.plan_code,
            plan_name=PLANS[grant.plan_code][0],
            expires_at=grant.expires_at,
        )
        if grant
        else None,
        plans=[
            dict(code=code, name=name, employee_limit=limit, monthly_price=price)
            for code, (name, limit, price) in PLANS.items()
        ],
    )


class Checkout(Schema):
    plan_code: Literal["kh4", "kh10", "kh20", "kh30", "kh50", "khmax"]
    months: Literal[1, 3, 6, 12]
    method: Literal["BANK_TRANSFER", "CARD"] = "BANK_TRANSFER"


def checkout_form(item, merchant, secret):
    order = order_dto(item)
    if order["bank_transfer"]:
        return dict(order=order, checkout_url=None, checkout_fields=None)
    path = f"{ORIGIN}/branches/{item.branch_id}/subscription?payment={item.id}"
    fields = dict(
        order_amount=str(item.amount_vnd),
        merchant=merchant,
        currency="VND",
        operation="PURCHASE",
        order_description=f"KHub {item.plan_name} {item.months} thang",
        order_invoice_number=item.id,
        customer_id=item.created_by,
        payment_method=item.method,
        success_url=path + "&checkout=returned",
        error_url=path + "&checkout=error",
        cancel_url=path + "&checkout=cancelled",
    )
    fields["signature"] = sign(fields, secret)
    host = "pay-sandbox.sepay.vn" if item.environment == "sandbox" else "pay.sepay.vn"
    return dict(
        order=order,
        checkout_url=f"https://{host}/v1/checkout/init",
        checkout_fields=fields,
    )


@router.post("/branches/{bid}/subscription/orders", status_code=201)
def create_order(
    bid: str,
    data: Checkout,
    idempotency_key: str = Header(min_length=16, max_length=100),
    user=Depends(owner),
    db=Depends(get_db),
):
    branch_scope(db, user, bid, lock=True)
    environment, merchant, secret, _, ready, methods = settings()
    if not ready or data.method not in methods:
        raise HTTPException(503, "Phương thức thanh toán SePay chưa được cấu hình.")
    from .api import idem

    def choose_order():
        previous = db.scalar(
            select(m.SubscriptionOrder).where(
                m.SubscriptionOrder.branch_id == bid,
                m.SubscriptionOrder.idempotency_key == idempotency_key,
            )
        )
        if previous:
            if (
                previous.created_by,
                previous.plan_code,
                previous.months,
                previous.method,
                previous.environment,
            ) != (user.id, data.plan_code, data.months, data.method, environment):
                raise HTTPException(409, "Mã yêu cầu đã dùng cho nội dung khác.")
            return {"order_id": previous.id}

        name, _, price = PLANS[data.plan_code]
        pending = db.scalar(
            select(m.SubscriptionOrder)
            .where(
                m.SubscriptionOrder.branch_id == bid,
                m.SubscriptionOrder.created_by == user.id,
                m.SubscriptionOrder.plan_code == data.plan_code,
                m.SubscriptionOrder.months == data.months,
                m.SubscriptionOrder.method == data.method,
                m.SubscriptionOrder.environment == environment,
                m.SubscriptionOrder.merchant_id == merchant,
                m.SubscriptionOrder.status == "pending",
                m.SubscriptionOrder.expires_at > m.now(),
            )
            .order_by(m.SubscriptionOrder.created_at, m.SubscriptionOrder.id)
            .limit(1)
        )
        if pending:
            return {"order_id": pending.id}
        item = m.SubscriptionOrder(
            id="KH" + uuid4().hex,
            branch_id=bid,
            created_by=user.id,
            idempotency_key=idempotency_key,
            plan_code=data.plan_code,
            plan_name=name,
            months=data.months,
            amount_vnd=price * data.months,
            method=data.method,
            environment=environment,
            merchant_id=merchant,
            status="pending",
            expires_at=m.now() + timedelta(hours=24),
        )
        db.add(item)
        db.flush()
        svc.audit(db, user, "subscription.order.create", item.id)
        return {"order_id": item.id}

    checkout = idem(
        db,
        user,
        idempotency_key,
        f"subscription.checkout:{bid}",
        {**data.model_dump(), "environment": environment},
        choose_order,
    )
    item = db.get(m.SubscriptionOrder, checkout["order_id"])
    if (
        item.status != "pending"
        or item.expires_at <= m.now()
        or item.merchant_id != merchant
    ):
        raise HTTPException(409, "Đơn đã xử lý, hết hạn hoặc cần đối soát.")
    limit = PLANS[item.plan_code][1]
    if limit is not None and active_employee_count(db, bid) > limit:
        raise HTTPException(409, "Số nhân viên đang hoạt động vượt giới hạn gói.")
    return checkout_form(item, merchant, secret)


@router.post("/brand/orders/{oid}/resume")
def resume_order(oid: str, user=Depends(owner), db=Depends(get_db)):
    branch_scope(db, user, user.branch_id, lock=True)
    item = db.get(m.SubscriptionOrder, oid)
    environment, merchant, secret, _, ready, methods = settings()
    if not item or item.created_by != user.id or item.branch_id != user.branch_id:
        raise HTTPException(404, "Không tìm thấy đơn.")
    if (
        not ready
        or item.method not in methods
        or item.environment != environment
        or item.merchant_id != merchant
        or item.status != "pending"
        or item.expires_at <= m.now()
    ):
        raise HTTPException(409, "Đơn không còn khả dụng.")
    limit = PLANS[item.plan_code][1]
    if limit is not None and active_employee_count(db, item.branch_id) > limit:
        raise HTTPException(409, "Số nhân viên đang hoạt động vượt giới hạn gói.")
    return checkout_form(item, merchant, secret)


@router.get("/branches/{bid}/subscription/orders/{oid}")
def get_order(bid: str, oid: str, user=Depends(owner), db=Depends(get_db)):
    branch_scope(db, user, bid)
    item = db.get(m.SubscriptionOrder, oid)
    if not item or item.branch_id != bid:
        raise HTTPException(404, "Không tìm thấy đơn thanh toán.")
    return order_dto(item)


def exact_amount(value, expected):
    try:
        amount = Decimal(str(value))
        return amount.is_finite() and amount == expected
    except (InvalidOperation, ValueError):
        return False


def lock_payment_order(db, item):
    # Lock order is branch -> order everywhere, including concurrent payments.
    db.scalar(select(m.Branch).where(m.Branch.id == item.branch_id).with_for_update())
    db.refresh(item, with_for_update=True)


@router.post("/payments/sepay/bank-webhook")
async def bank_webhook(
    request: Request,
    x_sepay_signature: str = Header(default=""),
    x_sepay_timestamp: str = Header(default=""),
    db=Depends(get_db),
):
    environment, merchant, _, _, ready, _ = settings()
    config = bank_qr_settings()
    if not ready or environment != "production" or not config:
        raise HTTPException(503, "Xác nhận VietQR chưa sẵn sàng.")
    _, account, secret = config
    if (
        not re.fullmatch(r"[0-9]{1,12}", x_sepay_timestamp)
        or abs(m.now().timestamp() - int(x_sepay_timestamp)) > 300
        or not re.fullmatch(r"sha256=[a-f0-9]{64}", x_sepay_signature)
    ):
        raise HTTPException(401, "Webhook không hợp lệ.")
    body = await request.body()
    signature = hmac.new(
        secret.encode(), x_sepay_timestamp.encode() + b"." + body, hashlib.sha256
    ).hexdigest()
    if not hmac.compare_digest(x_sepay_signature, f"sha256={signature}"):
        raise HTTPException(401, "Webhook không hợp lệ.")
    try:
        payload = json.loads(body)
    except (json.JSONDecodeError, UnicodeDecodeError):
        raise HTTPException(422, "JSON webhook không hợp lệ.") from None
    if not isinstance(payload, dict):
        raise HTTPException(422, "Cấu trúc webhook không hợp lệ.")
    if payload.get("transferType") != "in" or payload.get("accountNumber") != account:
        return dict(success=True, processed=False)
    references = {
        reference
        for field in ("content", "code")
        for reference in TRANSFER_REFERENCE.findall(str(payload.get(field, "")).upper())
    }
    if len(references) != 1:
        return dict(success=True, processed=False)
    invoice = "KH" + next(iter(references))[2:].lower()
    item = db.get(m.SubscriptionOrder, invoice)
    if (
        not item
        or item.environment != environment
        or item.merchant_id != merchant
        or item.method != "BANK_TRANSFER"
    ):
        return dict(success=True, processed=False)
    txid = payload.get("id")
    amount = payload.get("transferAmount")
    try:
        transferred_at = datetime.strptime(
            str(payload.get("transactionDate", "")), "%Y-%m-%d %H:%M:%S"
        ).replace(tzinfo=ZoneInfo("Asia/Ho_Chi_Minh"))
    except ValueError:
        raise HTTPException(422, "Thời điểm chuyển khoản không hợp lệ.") from None
    if (
        type(txid) is not int
        or not 0 < txid < 2**63
        or type(amount) is not int
        or amount <= 0
    ):
        raise HTTPException(422, "Dữ liệu chuyển khoản không hợp lệ.")
    lock_payment_order(db, item)
    review_action = None
    if amount != item.amount_vnd:
        review_action = "subscription.bank.amount.review"
    elif not item.created_at.replace(microsecond=0) <= transferred_at < item.expires_at:
        review_action = "subscription.bank.timing.review"
    return confirm_payment(db, item, f"sepay-bank:{txid}", review_action)


@router.post("/payments/sepay/ipn")
async def ipn(
    request: Request, x_secret_key: str = Header(default=""), db=Depends(get_db)
):
    environment, merchant, _, secret, ready, _ = settings()
    if not ready:
        raise HTTPException(503, "Thanh toán chưa sẵn sàng.")
    if not hmac.compare_digest(x_secret_key.encode(), secret.encode()):
        raise HTTPException(401, "IPN không hợp lệ.")
    try:
        payload = await request.json()
    except (json.JSONDecodeError, UnicodeDecodeError):
        raise HTTPException(422, "JSON IPN không hợp lệ.") from None
    if (
        not isinstance(payload, dict)
        or not isinstance(payload.get("order"), dict)
        or not isinstance(payload.get("transaction"), dict)
    ):
        raise HTTPException(422, "Cấu trúc IPN không hợp lệ.")
    order, transaction = payload["order"], payload["transaction"]
    item = db.get(m.SubscriptionOrder, str(order.get("order_invoice_number", "")))
    if not item:
        raise HTTPException(404, "Không tìm thấy đơn thanh toán.")
    lock_payment_order(db, item)
    if item.environment != environment or item.merchant_id != merchant:
        raise HTTPException(409, "Sai môi trường hoặc đơn vị nhận thanh toán.")
    event = payload.get("notification_type")
    if event == "TRANSACTION_VOID":
        # Preserve the paid grant pending manual reconciliation; never extend it again.
        if item.status == "review_required" or (
            item.provider_transaction_id
            and item.provider_transaction_id.startswith("sepay-bank:")
        ):
            return dict(success=True, processed=False)
        item.status = "review_required"
        db.add(
            m.Audit(
                branch_id=item.branch_id,
                actor_id=item.created_by,
                action="subscription.void.review",
                resource_id=item.id,
            )
        )
        return dict(success=True, processed=False)
    if event != "ORDER_PAID":
        return dict(success=True, processed=False)
    txid = transaction.get("transaction_id") or transaction.get("id")
    if (
        not isinstance(txid, str)
        or not 1 <= len(txid) <= 120
        or order.get("order_status") != "CAPTURED"
        or transaction.get("transaction_status") != "APPROVED"
        or order.get("order_currency") != "VND"
        or transaction.get("transaction_currency") != "VND"
        or not exact_amount(order.get("order_amount"), item.amount_vnd)
        or not exact_amount(transaction.get("transaction_amount"), item.amount_vnd)
        or transaction.get("payment_method") != item.method
    ):
        raise HTTPException(409, "Thông tin giao dịch không khớp đơn thanh toán.")
    return confirm_payment(db, item, txid)


def confirm_payment(db, item, txid, review_action=None):
    if item.status == "paid" and item.provider_transaction_id != txid:
        raise HTTPException(409, "Đơn đã có giao dịch khác; cần đối soát.")
    if item.status == "paid" or (
        item.status == "review_required"
        and txid.startswith("sepay-bank:")
        and item.provider_transaction_id == txid
    ):
        return dict(success=True, processed=False)
    if item.status != "pending":
        raise HTTPException(409, "Đơn cần được đối soát.")
    if db.scalar(
        select(m.SubscriptionOrder.id).where(
            m.SubscriptionOrder.environment == item.environment,
            m.SubscriptionOrder.provider_transaction_id == txid,
        )
    ):
        raise HTTPException(409, "Giao dịch đã được sử dụng.")
    if item.cancelled_at:
        review_action = "subscription.cancelled.review"
    environment = item.environment
    grant = db.get(m.BranchSubscription, (item.branch_id, environment))
    now = m.now()
    limit = PLANS[item.plan_code][1]
    if (
        not review_action
        and limit is not None
        and active_employee_count(db, item.branch_id) > limit
    ):
        review_action = "subscription.capacity.review"
    if review_action:
        item.status, item.paid_at, item.provider_transaction_id = (
            "review_required",
            None if review_action == "subscription.bank.amount.review" else now,
            txid,
        )
        db.add(
            m.Audit(
                branch_id=item.branch_id,
                actor_id=item.created_by,
                action=review_action,
                resource_id=item.id,
            )
        )
        db.flush()
        return dict(success=True, processed=False)
    # Renew the same plan from its current expiry; a different plan starts now.
    # User explicitly chose immediate changes without refund or credit.
    start = (
        max(now, grant.expires_at)
        if grant and grant.plan_code == item.plan_code
        else now
    )
    expiry = add_months(start, item.months)
    if environment == "production":
        from .brand import credits, earn

        for credit in credits(db, item.branch_id, item.created_by):
            expiry = add_months(expiry, 3)
            credit.applied_at = now
        earn(db, item, now)
    if not grant:
        grant = m.BranchSubscription(
            branch_id=item.branch_id,
            environment=environment,
            plan_code=item.plan_code,
            expires_at=expiry,
        )
        db.add(grant)
    else:
        grant.plan_code, grant.expires_at = item.plan_code, expiry
    item.status, item.paid_at, item.provider_transaction_id, item.service_expires_at = (
        "paid",
        now,
        txid,
        expiry,
    )
    # Sandbox proves the flow without granting live payroll access.
    if environment == "production":
        access = db.get(m.PayrollAccess, item.branch_id)
        if access:
            access.plan_name, access.expires_at = item.plan_name, expiry
        else:
            db.add(
                m.PayrollAccess(
                    branch_id=item.branch_id,
                    plan_name=item.plan_name,
                    expires_at=expiry,
                )
            )
    db.add(
        m.Audit(
            branch_id=item.branch_id,
            actor_id=item.created_by,
            action="subscription.payment.confirm",
            resource_id=item.id,
        )
    )
    db.flush()
    return dict(success=True, processed=True)
