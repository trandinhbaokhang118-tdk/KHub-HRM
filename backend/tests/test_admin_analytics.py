import asyncio
import time
from builtins import anext
from datetime import datetime, timezone

from sqlalchemy import select

from backend.app import models as m
from backend.app.analytics_events import AnalyticsFeed
from backend.app.admin_revenue import ServiceReceipt
from backend.app.db import SessionLocal
from backend.tests.test_admin_operations import admin_client


def test_analytics_events(fixture):
    path = "/api/v1/admin/analytics/events"
    for role in ("manager", "alice"):
        assert fixture["clients"][role].get(path).status_code == 403
    unverified, _ = admin_client(fixture["branch"], False)
    assert unverified.get(path).status_code == 403

    async def check():
        feed = AnalyticsFeed()
        first = feed.events(time.time() + 30)
        second = feed.events(time.time() + 30)
        try:
            assert await anext(first) == "data: ready\n\n"
            listener = feed.listener
            assert await anext(second) == "data: ready\n\n"
            assert feed.listener is listener
            with SessionLocal() as db:
                db.execute(m.User.__table__.update().values(active=False))
                db.rollback()
            with SessionLocal.begin() as db:
                db.execute(ServiceReceipt.__table__.delete())
            for stream in (first, second):
                assert await anext(stream) == "data: receipts\n\n"
            with SessionLocal.begin() as db:
                db.execute(m.SubscriptionOrder.__table__.delete())
            assert await anext(first) == "data: sepay\n\n"
        finally:
            await first.aclose()
            await second.aclose()
        assert not feed.clients

    asyncio.run(asyncio.wait_for(check(), 12))


def test_analytics_boundaries_comparison_and_permissions(fixture, monkeypatch):
    client, uid = admin_client(fixture["branch"])
    with SessionLocal.begin() as db:
        oid = db.scalar(select(m.Organization.id))
        original = ServiceReceipt(
            organization_id=oid,
            actor_id=uid,
            amount_vnd=50,
            reference="ORIGINAL-REVERSAL",
            note="Synthetic original outside reporting window",
            received_at=datetime(2022, 1, 1, tzinfo=timezone.utc),
        )
        db.add(original)
        db.flush()
        for i, (at, amount) in enumerate(
            [
                ("2024-01-31T16:59:59+00:00", 70),  # Jan 31 23:59:59 HCM
                ("2024-01-31T17:00:00+00:00", 100),  # Feb 1 00:00 HCM
                ("2024-02-29T16:59:59+00:00", 200),  # Leap day included
                ("2024-02-29T17:00:00+00:00", 900),  # Mar 1 excluded
                ("2024-02-28T02:00:00+00:00", -50),
            ]
        ):
            db.add(
                ServiceReceipt(
                    organization_id=oid,
                    actor_id=uid,
                    amount_vnd=amount,
                    reference=f"ANALYTICS-{i}",
                    note="Synthetic analytics receipt",
                    received_at=datetime.fromisoformat(at),
                    reversal_of=original.id if amount < 0 else None,
                )
            )
    path = "/api/v1/admin/analytics?mode=month&anchor=2024-02-15"
    for role in ("manager", "alice"):
        assert fixture["clients"][role].get(path).status_code == 403
    unverified, _ = admin_client(fixture["branch"], False)
    assert unverified.get(path).status_code == 403
    response = client.get(path)
    assert response.status_code == 200, response.text
    report = response.json()
    assert len(report["points"]) == 29
    assert report["metrics"]["gross"]["current"] == 300
    assert report["metrics"]["reversed"]["current"] == 50
    assert report["metrics"]["net"] == {
        "current": 250,
        "previous": 70,
        "delta": 180,
        "percent": 257.14,
    }
    assert report["points"][-1]["gross"] == 200
    assert report["accounts"] == {"users": 4, "employees": 3, "owners": 1, "active": 4}
    assert report["metrics"]["count"]["current"] == 3
    assert sum(p["net"] for p in report["points"]) == 250
    quarter = client.get(
        "/api/v1/admin/analytics?mode=quarter&anchor=2024-03-30"
    ).json()
    assert len(quarter["points"]) == 3
    assert quarter["metrics"]["net"]["current"] == 1220
    assert quarter["metrics"]["net"]["percent"] is None
    year = client.get("/api/v1/admin/analytics?mode=year&anchor=2024-06-01").json()
    assert len(year["points"]) == 12 and year["metrics"]["net"]["current"] == 1220
    day = client.get("/api/v1/admin/analytics?mode=day&anchor=2024-02-29").json()
    assert len(day["points"]) == 24 and day["metrics"]["net"]["current"] == 200
    assert (
        client.get("/api/v1/admin/analytics?mode=unknown&anchor=2024-02-01").status_code
        == 422
    )
    assert (
        client.get("/api/v1/admin/analytics?mode=month&anchor=1999-01-01").status_code
        == 422
    )

    # Partial March compares through the same local day/time in February, capped
    # at leap-month end rather than spilling into March or using full March.
    monkeypatch.setattr(m, "now", lambda: datetime(2024, 3, 31, 5, tzinfo=timezone.utc))
    partial = client.get("/api/v1/admin/analytics?mode=month&anchor=2024-03-01").json()
    assert partial["partial"]
    assert partial["previous_end_exclusive"].startswith("2024-03-01T00:00:00")
    assert partial["metrics"]["net"]["previous"] == 250
    assert partial["metrics"]["net"]["current"] == 900
    future = client.get("/api/v1/admin/analytics?mode=month&anchor=2024-04-01").json()
    assert future["future"] and not any(p["observed"] for p in future["points"])
    assert future["metrics"]["net"]["current"] == 0


def test_sepay_analytics_counts_confirmed_production_money_only(fixture):
    client, uid = admin_client(fixture["branch"])
    at = datetime(2024, 2, 29, 16, 59, tzinfo=timezone.utc)
    with SessionLocal.begin() as db:
        for i, (environment, status, paid_at, txid) in enumerate(
            [
                ("production", "paid", at, "confirmed"),
                ("production", "review_required", at, "capacity-review"),
                ("sandbox", "paid", at, "confirmed"),
                ("production", "pending", None, None),
                ("production", "paid", at, None),
                ("production", "paid", at.replace(hour=17), "next-month"),
            ]
        ):
            db.add(
                m.SubscriptionOrder(
                    branch_id=fixture["branch"],
                    created_by=uid,
                    idempotency_key=f"analytics-{i}",
                    plan_code="kh10",
                    plan_name="KH10",
                    months=1,
                    amount_vnd=150000,
                    method="BANK_TRANSFER",
                    merchant_id="fixture",
                    environment=environment,
                    status=status,
                    expires_at=at,
                    paid_at=paid_at,
                    provider_transaction_id=txid,
                )
            )
    path = "/api/v1/admin/analytics?mode=month&anchor=2024-02-29"
    assert fixture["clients"]["alice"].get(path + "&source=sepay").status_code == 403
    response = client.get(path + "&source=sepay")
    assert response.status_code == 200, response.text
    report = response.json()
    assert report["scope"] == "sepay_production"
    assert report["metrics"]["gross"]["current"] == 300000
    assert report["metrics"]["count"]["current"] == 2
    assert report["points"][-1]["gross"] == 300000
    assert client.get(path).json()["metrics"]["gross"]["current"] == 0
    client.close()
