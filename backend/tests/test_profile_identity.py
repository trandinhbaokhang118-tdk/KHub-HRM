import base64
from io import BytesIO
from PIL import Image
from backend.app import models as m
from backend.app.db import SessionLocal


def picture():
    buf = BytesIO()
    Image.new("RGB", (8, 8), "white").save(buf, format="PNG")
    return base64.b64encode(buf.getvalue()).decode()


def payload(version=0, **changes):
    return {
        "version": version,
        "identity_type": "cccd",
        "identity_number": "000000000001",
        "identity_date": "2020-01-01",
        "front": picture(),
        "back": picture(),
        **changes,
    }


def test_account_identity_roundtrip_private_metadata_and_atomic_failure(fixture):
    owner = fixture["clients"]["manager"]
    initial = owner.get("/api/v1/account/identity")
    assert initial.status_code == 200 and initial.json()["version"] == 0
    assert "no-store" in initial.headers["cache-control"]
    response = owner.put("/api/v1/account/identity", json=payload())
    assert response.status_code == 200, response.text
    saved = owner.get("/api/v1/account/identity").json()
    assert saved["version"] == 1 and saved["front"]["mime"] == "image/jpeg"
    basic = owner.get("/api/v1/account/profile").json()
    assert basic["identity_front_saved"] and "identity_front" not in basic["personal"]
    assert owner.put("/api/v1/account/identity", json=payload()).status_code == 409
    assert (
        owner.put(
            "/api/v1/account/identity", json=payload(1, back="not-base64")
        ).status_code
        == 422
    )
    assert owner.get("/api/v1/account/identity").json()["version"] == 1
    switched = owner.put(
        "/api/v1/account/identity",
        json=payload(
            1, identity_type="passport", identity_number="P00000001", back=None
        ),
    )
    assert switched.status_code == 200, switched.text
    assert owner.get("/api/v1/account/identity").json()["back"] is None
    assert (
        fixture["clients"]["alice"].get("/api/v1/account/identity").status_code == 403
    )


def test_employee_documents_scope_self_isolation_and_section_preserves_images(fixture):
    f = fixture
    owner, alice, bob = (f["clients"][key] for key in ("manager", "alice", "bob"))
    eid = f["employees"][0]
    url = f"/api/v1/employee-records/{eid}/identity"
    assert alice.get(url).status_code == 403
    response = owner.put(url, json=payload(1))
    assert response.status_code == 200, response.text
    assert alice.get("/api/v1/mobile/own-identity").json()["front"]
    assert bob.get("/api/v1/mobile/own-identity").json()["front"] is None
    assert owner.get(f"/api/v1/employee-records/{eid}").json()["identity_front_saved"]
    assert (
        owner.put(
            f"/api/v1/employee-records/{eid}/sections/additional",
            json={"version": 2, "values": {"emergency_phone": "0900000000"}},
        ).status_code
        == 200
    )
    assert owner.get(url).json()["version"] == 3
    assert owner.get(url).json()["front"]
    assert alice.put("/api/v1/mobile/own-identity", json=payload(2)).status_code == 409
    assert alice.put("/api/v1/mobile/own-identity", json=payload(3)).status_code == 200
    with SessionLocal.begin() as db:
        branch = m.Branch(name="Foreign identity fixture")
        db.add(branch)
        db.flush()
        emp = m.Employee(
            branch_id=branch.id,
            code="FOREIGN",
            name="Foreign fixture",
            position="Staff",
            weekly_minutes=2400,
            target_minutes=1920,
        )
        db.add(emp)
        db.flush()
        foreign_id = emp.id
    assert (
        owner.get(f"/api/v1/employee-records/{foreign_id}/identity").status_code == 404
    )
    assert (
        owner.put(
            f"/api/v1/employee-records/{foreign_id}/identity", json=payload(1)
        ).status_code
        == 404
    )
    bad = owner.put(
        f"/api/v1/employee-records/{eid}/sections/basic",
        json={
            "version": 4,
            "values": {"last_name": "Fixture", "first_name": "Updated"},
        },
    )
    assert bad.status_code == 422
    values = {
        "last_name": "Fixture",
        "first_name": "Updated",
        "email": "fixture@example.test",
        "phone": "0900000000",
        "birth_date": "2000-01-01",
        "gender": "Chưa cung cấp",
        "bank": "",
        "bank_account": "",
        "province": "Fixture",
        "ward": "Fixture",
        "address": "Fixture",
        "current_province": "Fixture",
        "current_ward": "Fixture",
        "current_address": "Fixture",
    }
    saved = owner.put(
        f"/api/v1/employee-records/{eid}/sections/basic",
        json={"version": 4, "values": values},
    )
    assert saved.status_code == 200, saved.text
    record = owner.get(f"/api/v1/employee-records/{eid}").json()
    assert record["name"] == "Fixture Updated" and record["identity_front_saved"]
    assert record["personal"]["phone"] == values["phone"] and record["version"] == 5
    too_long = owner.put(
        f"/api/v1/employee-records/{eid}/sections/basic",
        json={"version": 5, "values": {**values, "last_name": "A" * 81}},
    )
    assert too_long.status_code == 422
    note = owner.put(
        f"/api/v1/employee-records/{eid}/sections/attendance",
        json={
            "version": 5,
            "values": {"attendance_note": "Ghi chú fixture, không đổi policy"},
        },
    )
    assert note.status_code == 200, note.text
    assert owner.get(f"/api/v1/employee-records/{eid}/identity").json()["front"]


def test_identity_invalid_dates_and_parallel_version_guard(fixture):
    from concurrent.futures import ThreadPoolExecutor
    from threading import Barrier
    from starlette.testclient import TestClient
    from backend.app.main import app

    owner = fixture["clients"]["manager"]
    for changes in [
        {"identity_date": "2999-01-01"},
        {"identity_date": "2026-02-30"},
        {"identity_number": "invalid"},
        {"front": None},
    ]:
        assert (
            owner.put("/api/v1/account/identity", json=payload(**changes)).status_code
            == 422
        )
    barrier = Barrier(2)

    def save(_):
        with TestClient(app) as client:
            client.headers["Authorization"] = owner.headers["Authorization"]
            client.headers["Origin"] = owner.headers["Origin"]
            barrier.wait(timeout=10)
            return client.put("/api/v1/account/identity", json=payload()).status_code

    with ThreadPoolExecutor(max_workers=2) as pool:
        assert sorted(pool.map(save, (1, 2))) == [200, 409]
    assert owner.get("/api/v1/account/identity").json()["version"] == 1
