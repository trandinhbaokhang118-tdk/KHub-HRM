from datetime import datetime, timedelta
from types import SimpleNamespace
from zoneinfo import ZoneInfo

import pytest
from pydantic import ValidationError
from sqlalchemy import select
from backend.app import models as m
from backend.app.db import SessionLocal
from backend.app.registration_settings import Settings, window, run_registration_reviews
from conftest import post

ZONE = ZoneInfo("Asia/Ho_Chi_Minh")


def test_windows_daily_monthly_leap_and_interval():
    period = SimpleNamespace(
        start_at=datetime(2032, 3, 1, tzinfo=ZONE),
        deadline=datetime(2032, 4, 1, tzinfo=ZONE),
    )
    start, end = window(period, Settings(cadence="monthly", close_month_day=31))
    assert start == datetime(2032, 2, 1, tzinfo=ZONE)
    assert end == datetime(2032, 3, 1, tzinfo=ZONE)
    start, end = window(
        period,
        Settings(cadence="daily", advance_days=2),
        datetime(2032, 3, 5, 8, tzinfo=ZONE),
    )
    assert start == datetime(2032, 3, 3, tzinfo=ZONE)
    assert end == datetime(2032, 3, 4, tzinfo=ZONE)
    period.deadline = datetime(2032, 3, 3, 12, tzinfo=ZONE)
    assert (
        window(
            period,
            Settings(cadence="daily", advance_days=2),
            datetime(2032, 3, 5, tzinfo=ZONE),
        )[1]
        == period.deadline
    )
    for data in [
        {"cadence": "daily", "open_time": "23:00", "close_time": "07:00"},
        {"cadence": "monthly", "open_month_day": 30, "close_month_day": 1},
        {"open_time": "24:00"},
    ]:
        with pytest.raises(ValidationError):
            Settings(**data)


def test_saved_modes_acl_version_and_foreign_template(fixture):
    owner, alice = fixture["clients"]["manager"], fixture["clients"]["alice"]
    config = owner.get("/api/v1/registration-settings").json()
    for cadence in ["daily", "weekly", "monthly"]:
        result = owner.put(
            "/api/v1/registration-settings",
            json={**config, "cadence": cadence, "allow_overlap": False},
        )
        assert result.status_code == 200, result.text
        assert (
            owner.put("/api/v1/registration-settings", json=config).status_code == 409
        )
        config = result.json()
        assert owner.get("/api/v1/registration-settings").json() == config
        assert (
            alice.put("/api/v1/registration-settings", json=config).status_code == 403
        )
    with SessionLocal.begin() as db:
        other = m.Branch(name="Foreign")
        db.add(other)
        db.flush()
        foreign_branch = other.id
        template = m.ShiftTemplate(
            branch_id=other.id,
            name="Foreign shift",
            start_minute=480,
            end_minute=720,
            requirements=[],
        )
        db.add(template)
        db.flush()
        tid = template.id
    assert owner.get(
        "/api/v1/registration-settings", headers={"X-Branch-ID": foreign_branch}
    ).status_code in (403, 404)
    result = owner.put(
        "/api/v1/registration-settings",
        json={**config, "shift_rules": [{"day": 0, "template_id": tid}]},
    )
    assert result.status_code == 422
    assert owner.get("/api/v1/registration-settings").json() == config


def test_daily_shift_rules_overlap_close_boundary_and_worker(fixture, monkeypatch):
    owner, alice = fixture["clients"]["manager"], fixture["clients"]["alice"]
    pid = fixture["period"]
    with SessionLocal.begin() as db:
        shift = db.scalar(
            select(m.Shift).where(m.Shift.period_id == pid).order_by(m.Shift.start_at)
        )
        start = shift.start_at.astimezone(ZONE)
        end = shift.end_at.astimezone(ZONE)
        template = m.ShiftTemplate(
            branch_id=fixture["branch"],
            name=shift.label,
            start_minute=start.hour * 60 + start.minute,
            end_minute=end.hour * 60 + end.minute,
            requirements=[],
        )
        db.add(template)
        db.flush()
        tid = template.id
        sid = shift.id
        overlap = m.Shift(
            period_id=pid,
            label="Overlap",
            start_at=shift.start_at + timedelta(minutes=15),
            end_at=shift.end_at,
        )
        db.add(overlap)
        db.flush()
        oid = overlap.id
        # Daily registration for later days needs a period deadline beyond these windows.
        db.get(m.Period, pid).deadline = db.get(m.Period, pid).end_at
    config = owner.get("/api/v1/registration-settings").json()
    config = {
        **config,
        "cadence": "daily",
        "allow_overlap": False,
        "open_time": "07:00",
        "close_time": "22:00",
        "shift_rules": [{"day": start.weekday(), "template_id": tid}],
    }
    result = owner.put("/api/v1/registration-settings", json=config)
    assert result.status_code == 200, result.text
    config = result.json()
    clock = datetime.combine(
        start.date() - timedelta(days=1), datetime.min.time(), ZONE
    ) + timedelta(hours=7)
    monkeypatch.setattr(m, "now", lambda: clock)
    assert post(alice, f"/shifts/{sid}/registrations/me", {}).status_code == 200
    assert post(alice, f"/shifts/{oid}/registrations/me", {}).status_code == 409
    config = owner.put(
        "/api/v1/registration-settings", json={**config, "shift_rules": None}
    ).json()
    assert post(alice, f"/shifts/{oid}/registrations/me", {}).status_code == 409
    config = owner.put(
        "/api/v1/registration-settings", json={**config, "allow_overlap": True}
    ).json()
    assert post(alice, f"/shifts/{oid}/registrations/me", {}).status_code == 200
    clock = clock.replace(hour=22, minute=1)
    assert alice.delete(f"/api/v1/shifts/{sid}/registrations/me").status_code == 409
    config = owner.put(
        "/api/v1/registration-settings", json={**config, "auto_review": True}
    ).json()
    # Other shifts in the week may still have open future windows; no premature review.
    run_registration_reviews()
    assert not owner.get(f"/api/v1/registration-settings/{pid}/review").json()[
        "reviewed"
    ]
    clock = clock + timedelta(days=7)
    run_registration_reviews()
    run_registration_reviews()
    result = owner.get(f"/api/v1/registration-settings/{pid}/review").json()
    assert result["reviewed"] and result["count"] == 2
    with SessionLocal() as db:
        assert db.get(m.RegistrationReview, pid)
        assert (
            db.scalar(select(m.Schedule).where(m.Schedule.period_id == pid)).state
            == "draft"
        )


def test_concurrent_configuration_save_has_one_winner(fixture):
    from concurrent.futures import ThreadPoolExecutor

    owner = fixture["clients"]["manager"]
    config = owner.get("/api/v1/registration-settings").json()

    def save(cadence):
        return owner.put(
            "/api/v1/registration-settings", json={**config, "cadence": cadence}
        ).status_code

    with ThreadPoolExecutor(max_workers=2) as pool:
        codes = list(pool.map(save, ["daily", "monthly"]))
    assert sorted(codes) == [200, 409]
    assert owner.get("/api/v1/registration-settings").json()["version"] == 1
