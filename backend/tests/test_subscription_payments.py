from concurrent.futures import ThreadPoolExecutor
from copy import deepcopy
from datetime import datetime, timezone
from uuid import uuid4

import pytest
from fastapi.testclient import TestClient
from sqlalchemy import func, select

from backend.app import models as m
from backend.app.db import SessionLocal
from backend.app.main import app
from backend.app.subscription_payments import add_months, sign
from conftest import post

IPN_SECRET = "synthetic-ipn-secret-for-tests-2026-khub"


@pytest.fixture(autouse=True)
def provider(monkeypatch):
    for key, value in {
        "SEPAY_PAYMENTS_ENABLED": "true",
        "SEPAY_ENVIRONMENT": "sandbox",
        "SEPAY_MERCHANT_ID": "test-merchant",
        "SEPAY_MERCHANT_SECRET_KEY": "test-merchant-key",
        "SEPAY_IPN_SECRET_KEY": IPN_SECRET,
        "SEPAY_CARD_ENABLED": "false",
    }.items():
        monkeypatch.setenv(key, value)


def checkout(info, plan="kh10", months=1, key=None):
    return post(
        info["clients"]["manager"],
        f"/branches/{info['branch']}/subscription/orders",
        {"plan_code": plan, "months": months, "method": "BANK_TRANSFER"},
        key,
    )


def notification(order, txid=None):
    return {
        "notification_type": "ORDER_PAID",
        "order": {
            "order_invoice_number": order["id"],
            "order_status": "CAPTURED",
            "order_currency": "VND",
            "order_amount": f"{order['amount_vnd']}.00",
        },
        "transaction": {
            "transaction_id": txid or str(uuid4()),
            "transaction_status": "APPROVED",
            "transaction_amount": str(order["amount_vnd"]),
            "transaction_currency": "VND",
            "payment_method": "BANK_TRANSFER",
        },
    }


def deliver(payload, secret=IPN_SECRET):
    with TestClient(app) as client:
        return client.post(
            "/api/v1/payments/sepay/ipn", json=payload, headers={"X-Secret-Key": secret}
        )


def test_checkout_authority_price_and_retry(fixture, monkeypatch):
    info, owner = fixture, fixture["clients"]["manager"]
    path = f"/branches/{info['branch']}/subscription"
    assert owner.get("/api/v1" + path).json()["ready"] is True
    assert fixture["clients"]["alice"].get("/api/v1" + path).status_code == 403
    assert owner.get("/api/v1/branches/foreign/subscription").status_code == 404
    key = str(uuid4())
    first = checkout(info, months=3, key=key)
    assert first.status_code == 201, first.text
    data = first.json()
    assert data["order"]["amount_vnd"] == 450000
    assert (
        checkout(info, months=3, key=key).json()["order"]["id"] == data["order"]["id"]
    )
    assert checkout(info, months=6, key=key).status_code == 409
    assert (
        post(
            owner, path + "/orders", {"plan_code": "kh10", "months": 1, "amount_vnd": 1}
        ).status_code
        == 422
    )
    assert (
        post(
            owner,
            path + "/orders",
            {"plan_code": "kh10", "months": 1, "method": "CARD"},
        ).status_code
        == 503
    )
    fields = data["checkout_fields"]
    assert fields["signature"] == sign(fields, "test-merchant-key")
    assert "test-merchant-key" not in first.text
    assert fields["order_invoice_number"] == data["order"]["id"]
    assert data["checkout_url"] == "https://pay-sandbox.sepay.vn/v1/checkout/init"
    with SessionLocal.begin() as db:
        for idx in range(3):
            db.add(
                m.Employee(
                    branch_id=info["branch"],
                    name="Capacity test",
                    code=f"capacity-{idx}",
                    weekly_minutes=2400,
                    active=True,
                )
            )
    assert checkout(info, plan="kh4").status_code == 409
    monkeypatch.setenv("SEPAY_PAYMENTS_ENABLED", "false")
    assert checkout(info).status_code == 503


def test_ipn_validation_and_sandbox_isolation(fixture, monkeypatch):
    info = fixture
    order = checkout(info).json()["order"]
    event = notification(order)
    assert deliver(event, "wrong").status_code == 401
    assert deliver([]).status_code == 422
    for obj, key, value in [
        ("order", "order_currency", "USD"),
        ("transaction", "transaction_amount", "1"),
        ("order", "order_amount", "NaN"),
        ("transaction", "transaction_status", "DECLINED"),
        ("transaction", "payment_method", "CARD"),
    ]:
        bad = deepcopy(event)
        bad[obj][key] = value
        assert deliver(bad).status_code == 409
    with SessionLocal() as db:
        old_expiry = db.get(m.PayrollAccess, info["branch"]).expires_at
        assert db.get(m.BranchSubscription, (info["branch"], "sandbox")) is None
    assert deliver(event).json()["processed"] is True
    assert deliver(event).json()["processed"] is False
    with SessionLocal() as db:
        assert db.get(m.PayrollAccess, info["branch"]).expires_at == old_expiry
        assert db.get(m.BranchSubscription, (info["branch"], "production")) is None
        assert db.get(m.BranchSubscription, (info["branch"], "sandbox")) is not None
    monkeypatch.setenv("SEPAY_ENVIRONMENT", "production")
    assert deliver(event).status_code == 409


def test_concurrent_duplicate_and_transaction_reuse(fixture):
    order = checkout(fixture).json()["order"]
    event = notification(order)
    with ThreadPoolExecutor(max_workers=2) as pool:
        results = list(pool.map(lambda _: deliver(event), range(2)))
    assert [r.status_code for r in results] == [200, 200]
    assert sum(r.json()["processed"] for r in results) == 1
    with SessionLocal() as db:
        assert (
            db.scalar(
                select(func.count())
                .select_from(m.Audit)
                .where(
                    m.Audit.resource_id == order["id"],
                    m.Audit.action == "subscription.payment.confirm",
                )
            )
            == 1
        )
        first_expiry = db.get(
            m.BranchSubscription, (fixture["branch"], "sandbox")
        ).expires_at
    second = checkout(fixture).json()["order"]
    assert (
        deliver(
            notification(second, event["transaction"]["transaction_id"])
        ).status_code
        == 409
    )
    assert deliver(notification(second)).status_code == 200
    with SessionLocal() as db:
        assert db.get(
            m.BranchSubscription, (fixture["branch"], "sandbox")
        ).expires_at == add_months(first_expiry, 1)


def test_production_change_plan_and_void(fixture, monkeypatch):
    monkeypatch.setenv("SEPAY_ENVIRONMENT", "production")
    info = fixture
    first = checkout(info, months=12).json()["order"]
    assert deliver(notification(first)).status_code == 200
    second = checkout(info, plan="kh20").json()["order"]
    event = notification(second)
    assert deliver(event).json()["processed"] is True
    with SessionLocal() as db:
        grant = db.get(m.BranchSubscription, (info["branch"], "production"))
        assert grant.plan_code == "kh20"
        assert grant.expires_at < add_months(m.now(), 2)
        assert db.get(m.PayrollAccess, info["branch"]).expires_at == grant.expires_at
        expiry = grant.expires_at
    event["notification_type"] = "TRANSACTION_VOID"
    assert deliver(event).status_code == 200
    event["notification_type"] = "ORDER_PAID"
    assert deliver(event).status_code == 409
    with SessionLocal() as db:
        assert (
            db.get(m.BranchSubscription, (info["branch"], "production")).expires_at
            == expiry
        )
        assert db.get(m.SubscriptionOrder, second["id"]).status == "review_required"
    assert add_months(datetime(2028, 1, 31, tzinfo=timezone.utc), 1).day == 29


def test_foreign_orders_and_revoked_ownership(fixture):
    info = fixture
    order = checkout(info).json()["order"]
    path = f"/api/v1/branches/{info['branch']}/subscription/orders/{order['id']}"
    assert info["clients"]["alice"].get(path).status_code == 403
    with SessionLocal.begin() as db:
        other = m.Branch(name="Other business")
        db.add(other)
        db.flush()
        foreign = m.SubscriptionOrder(
            id="KH" + uuid4().hex,
            branch_id=other.id,
            created_by=info["users"][0],
            idempotency_key=str(uuid4()),
            plan_code="kh10",
            plan_name="KH10",
            months=1,
            amount_vnd=150000,
            method="BANK_TRANSFER",
            environment="sandbox",
            merchant_id="test-merchant",
            status="pending",
            expires_at=m.now(),
        )
        db.add(foreign)
        foreign_id = foreign.id
    assert (
        info["clients"]["manager"]
        .get(path.replace(order["id"], foreign_id))
        .status_code
        == 404
    )
    with SessionLocal.begin() as db:
        db.delete(db.get(m.BranchOwnership, info["branch"]))
    assert checkout(info).status_code in {403, 404}


def test_capacity_changed_after_checkout_needs_review(fixture):
    order = checkout(fixture, plan="kh4").json()["order"]
    with SessionLocal.begin() as db:
        for idx in range(3):
            db.add(
                m.Employee(
                    branch_id=fixture["branch"],
                    name="Capacity changed",
                    code=f"change-{idx}",
                    weekly_minutes=2400,
                )
            )
    response = deliver(notification(order))
    assert response.status_code == 200, response.text
    assert response.json()["processed"] is False
    with SessionLocal() as db:
        assert db.get(m.SubscriptionOrder, order["id"]).status == "review_required"
        assert db.get(m.BranchSubscription, (fixture["branch"], "sandbox")) is None


def test_same_transaction_across_branches_is_atomic(fixture):
    first = checkout(fixture).json()["order"]
    with SessionLocal.begin() as db:
        branch = m.Branch(name="Second branch")
        db.add(branch)
        db.flush()
        bid = branch.id
        db.add(m.BranchOwnership(branch_id=bid, user_id=fixture["users"][0]))
    result = fixture["clients"]["manager"].post(
        f"/api/v1/branches/{bid}/subscription/orders",
        json={"plan_code": "kh10", "months": 1},
        headers={"X-Branch-ID": bid, "Idempotency-Key": str(uuid4())},
    )
    assert result.status_code == 201, result.text
    second = result.json()["order"]
    txid = str(uuid4())
    with ThreadPoolExecutor(max_workers=2) as pool:
        responses = list(
            pool.map(deliver, [notification(first, txid), notification(second, txid)])
        )
    assert sorted(r.status_code for r in responses) == [200, 409]
    with SessionLocal() as db:
        assert (
            db.scalar(
                select(func.count())
                .select_from(m.SubscriptionOrder)
                .where(m.SubscriptionOrder.status == "paid")
            )
            == 1
        )
        assert db.scalar(select(func.count()).select_from(m.BranchSubscription)) == 1


def test_free_capacity_and_production_purchase(fixture, monkeypatch):
    owner = fixture["clients"]["manager"]
    with SessionLocal.begin() as db:
        for employee_id in fixture["employees"]:
            db.get(m.Employee, employee_id).active = False

    def add(index):
        return post(
            owner, "/employees", {"code": f"LIMIT{index}", "name": f"Employee {index}"}
        )

    with ThreadPoolExecutor(max_workers=2) as pool:
        first = list(pool.map(add, range(2)))
    assert sorted(response.status_code for response in first) == [201, 409]
    blocked = next(response.json() for response in first if response.status_code == 409)
    assert blocked["code"] == "EMPLOYEE_LIMIT_REACHED"
    assert blocked["employee_limit"]["limit"] == 1
    assert blocked["employee_limit"]["can_upgrade"] is True

    order = checkout(fixture, plan="kh4").json()["order"]
    assert deliver(notification(order)).status_code == 200
    assert add(2).status_code == 409

    monkeypatch.setenv("SEPAY_ENVIRONMENT", "production")
    with ThreadPoolExecutor(max_workers=2) as pool:
        keys = [str(uuid4()), str(uuid4())]
        orders = list(
            pool.map(lambda key: checkout(fixture, plan="kh4", key=key), keys)
        )
    assert all(response.status_code == 201 for response in orders)
    order = orders[0].json()["order"]
    assert orders[1].json()["order"]["id"] == order["id"]
    event = notification(order)
    assert deliver(event).json()["processed"] is True
    assert deliver(event).json()["processed"] is False
    assert all(
        checkout(fixture, plan="kh4", key=key).status_code == 409 for key in keys
    )
    assert [add(index).status_code for index in (3, 4, 5, 6)] == [201, 201, 201, 409]
    with SessionLocal.begin() as db:
        grant = db.get(m.BranchSubscription, (fixture["branch"], "production"))
        assert grant.plan_code == "kh4"
        grant.expires_at = m.now()
    assert add(7).json()["employee_limit"]["limit"] == 1
