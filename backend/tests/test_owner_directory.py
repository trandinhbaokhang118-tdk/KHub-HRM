"""Directory owner projection stays outside scheduling employee records."""

from sqlalchemy import func, select
from backend.app import models as m
from backend.app.db import SessionLocal


def test_owner_directory_first_pagination_and_no_employee_mutation(fixture):
    owner = fixture["clients"]["manager"]
    with SessionLocal() as db:
        before = db.scalar(select(func.count()).select_from(m.Employee))
    ordinary = owner.get("/api/v1/employees?page_size=1").json()
    result = owner.get("/api/v1/employees?directory=true&page_size=1").json()
    row = result["items"][0]
    assert row["account_role"] == "owner"
    assert row["directory_account"] is True
    assert row["position"] == "Chủ thương hiệu"
    assert result["total"] == ordinary["total"] + 1
    second = owner.get("/api/v1/employees?directory=true&page_size=1&page=2").json()
    assert second["items"][0]["id"] == ordinary["items"][0]["id"]
    invitation = owner.get("/api/v1/employees?directory=true&has_account=false").json()
    assert all(not x.get("directory_account") for x in invitation["items"])
    searched = owner.get(
        "/api/v1/employees?directory=true&q=definitely-no-such-name"
    ).json()
    assert searched["total"] == 0
    with SessionLocal() as db:
        assert db.scalar(select(func.count()).select_from(m.Employee)) == before
    devices = owner.get("/api/v1/attendance-device/managed-devices?own_account=true")
    assert devices.status_code == 200
