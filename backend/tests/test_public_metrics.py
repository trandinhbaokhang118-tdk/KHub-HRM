from datetime import datetime, timedelta, timezone

from fastapi.testclient import TestClient
from sqlalchemy import select

from conftest import assign_all
from backend.app import models as m, public_metrics as metrics
from backend.app.db import SessionLocal
from backend.app.main import app


def reset(monkeypatch, at):
    monkeypatch.setattr(metrics, "now", lambda: at)
    monkeypatch.setattr(metrics, "_snapshot", None)
    monkeypatch.setattr(metrics, "_expires", 0.0)
    metrics.limiter.clear()


def test_public_contract_scope_cache_and_rate_limit(fixture, monkeypatch):
    at = datetime(2030, 1, 7, 2, tzinfo=timezone.utc)
    reset(monkeypatch, at)
    assign_all(fixture)
    with TestClient(app) as client:
        response = client.get("/api/v1/public/metrics")
        assert response.status_code == 200
        data = response.json()
        assert set(data) == {
            "day", "timezone", "updated_at", "refresh_seconds",
            "active_employees", "shifts_today", "scheduled_minutes_today",
        }
        assert data["active_employees"] == 3
        assert data["shifts_today"] == 1
        assert data["scheduled_minutes_today"] == 240
        assert data["day"] == "2030-01-07"
        assert response.headers["Cache-Control"] == "no-store"
        for query in ["?branch_id=" + fixture["branch"], "?day=2030-01-08", "?q=alice"]:
            assert client.get("/api/v1/public/metrics" + query).status_code == 400
        assert client.get("/api/v1/public/metrics", headers={"X-Branch-ID": fixture["branch"]}).status_code == 400
        with SessionLocal.begin() as db:
            db.get(m.Employee, fixture["employees"][0]).active = False
        assert client.get("/api/v1/public/metrics").json() == data
        monkeypatch.setattr(metrics, "_expires", 0.0)
        assert client.get("/api/v1/public/metrics").json()["active_employees"] == 2
        for _ in range(17):
            assert client.get("/api/v1/public/metrics").status_code == 200
        blocked = client.get("/api/v1/public/metrics")
        assert blocked.status_code == 429
        assert int(blocked.headers["Retry-After"]) > 0
        metrics.limiter.clear()
        monkeypatch.setattr(metrics, "now", lambda: at + timedelta(days=1))
        next_day = client.get("/api/v1/public/metrics").json()
        assert next_day["day"] == "2030-01-08"
        assert next_day["shifts_today"] == 1
        assert next_day["scheduled_minutes_today"] == 240


def test_overnight_day_boundary_demo_and_inactive(fixture, monkeypatch):
    assign_all(fixture)
    start = datetime(2030, 1, 6, 23, tzinfo=timezone(timedelta(hours=7)))
    with SessionLocal.begin() as db:
        first = db.scalar(select(m.ActiveAssignment).where(m.ActiveAssignment.employee_id == fixture["employees"][0]))
        first.start_at = start
        first.end_at = start + timedelta(hours=3)
    reset(monkeypatch, datetime(2030, 1, 6, 18, tzinfo=timezone.utc))
    with SessionLocal() as db:
        data = metrics.aggregate_metrics(db, metrics.now())
        assert data.day == "2030-01-07"
        assert data.shifts_today == 1
        assert data.scheduled_minutes_today == 120
        end = datetime(2030, 1, 7, 2, tzinfo=timezone(timedelta(hours=7)))
        first = db.scalar(select(m.ActiveAssignment).where(m.ActiveAssignment.employee_id == fixture["employees"][0]))
        first.end_at = end.replace(hour=0)
        db.flush()
        assert metrics.aggregate_metrics(db, metrics.now()).shifts_today == 0
    for field in ["demo", "active"]:
        with SessionLocal.begin() as db:
            setattr(db.get(m.Branch, fixture["branch"]), field, field == "demo")
        with SessionLocal() as db:
            data = metrics.aggregate_metrics(db, metrics.now())
            assert (data.active_employees, data.shifts_today, data.scheduled_minutes_today) == (0, 0, 0)
