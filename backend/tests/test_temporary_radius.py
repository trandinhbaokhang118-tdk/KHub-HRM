from datetime import datetime, timedelta

import pytest
from fastapi import HTTPException
from backend.app.attendance_device import GPS, effective_policy, position


def test_temporary_counter_radius_ends_at_noon():
    noon = datetime.fromisoformat("2026-12-25T12:00:00+07:00")
    before = noon - timedelta(seconds=1)
    config = dict(
        latitude=10,
        longitude=106,
        radius_m=1500,
        base_radius_m=400,
        accuracy_m=30,
        radius_until=noon.isoformat(),
        location_only=False,
    )
    gps = GPS(latitude=10.012267, longitude=106, accuracy=30, timestamp=before)
    assert position(gps, config, before)["distance_bucket_m"] == 1375
    for bad in [
        dict(accuracy=31),
        dict(latitude=10.0134),
        dict(timestamp=noon - timedelta(minutes=2)),
    ]:
        with pytest.raises(HTTPException) as error:
            position(gps.model_copy(update=bad), config, before)
        assert error.value.status_code == 422
    for now in [noon, noon + timedelta(seconds=1)]:
        with pytest.raises(HTTPException) as error:
            position(gps, config, now)
        assert "400 m" in error.value.detail
        restored = effective_policy(config, now)
        assert restored["radius_m"] == 400 and "radius_until" not in restored
        assert position(gps.model_copy(update={"latitude": 10}), config, now)
    assert config["radius_m"] == 1500
    assert effective_policy(dict(config, radius_until="bad"), before)["radius_m"] == 400


def test_policy_save_does_not_extend_temporary_radius(fixture, monkeypatch):
    from conftest import PASSWORD
    from backend.app.db import SessionLocal
    from backend.app import models as m
    from test_attendance_device import configure

    original = configure(fixture)
    owner = fixture["clients"]["manager"]
    employee = fixture["clients"]["alice"]
    endpoint = "/api/v1/attendance-device/"
    until = m.now() + timedelta(minutes=10)
    with SessionLocal.begin() as db:
        db.add(
            m.AttendancePolicy(
                branch_id=fixture["branch"],
                version=2,
                actor_id=fixture["users"][0],
                reason="Temporary test radius",
                config=dict(
                    original["config"],
                    base_radius_m=100,
                    radius_m=1500,
                    radius_until=until.isoformat(),
                ),
            )
        )
    assert employee.get(endpoint + "status").json()["policy"]["radius_m"] == 1500
    data = dict(
        original["config"],
        radius_m=1500,
        early_minutes=15,
        version=2,
        password=PASSWORD,
        reason="Update early check-in",
    )
    saved = owner.put(endpoint + "policy", json=data)
    assert saved.status_code == 200, saved.text
    assert saved.json()["config"]["radius_until"] == until.isoformat()
    monkeypatch.setattr(m, "now", lambda: until)
    for client, path, key in [
        (owner, "policy", "config"),
        (employee, "status", "policy"),
    ]:
        effective = client.get(endpoint + path).json()[key]
        assert effective["radius_m"] == 100 and effective["early_minutes"] == 15
        assert "radius_until" not in effective
