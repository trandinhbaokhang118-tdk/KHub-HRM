import base64
from concurrent.futures import ThreadPoolExecutor
from sqlalchemy import select, func
from backend.app import models as m
from backend.app.db import SessionLocal
from conftest import post


def test_address_roundtrip_and_legacy_compatibility(fixture):
    owner = fixture["clients"]["manager"]
    body = {
        "name": " New branch ",
        "province": " City ",
        "ward": " Ward ",
        "address_detail": " 12 Road ",
    }
    created = post(owner, "/branches", body)
    assert created.status_code == 201, created.text
    bid = created.json()["id"]
    row = next(x for x in owner.get("/api/v1/branches").json() if x["id"] == bid)
    assert row["address"] == "12 Road, Ward, City"
    assert row["province"] == "City" and row["ward"] == "Ward"
    assert (
        owner.put(
            f"/api/v1/branches/{bid}",
            json={**body, "version": row["version"], "ward": "New Ward"},
        ).status_code
        == 200
    )
    with SessionLocal() as db:
        assert db.get(m.Branch, bid).address == "12 Road, New Ward, City"
    assert (
        post(
            owner, "/branches", {"name": "Legacy", "address": "Old format"}
        ).status_code
        == 201
    )
    assert post(owner, "/branches", {"name": "  "}).status_code == 422
    assert (
        post(owner, "/branches", {"name": "Bad", "province": "City"}).status_code == 422
    )
    assert (
        post(
            owner,
            "/branches",
            {
                "name": "Bad",
                "province": "a" * 80,
                "ward": "b" * 80,
                "address_detail": "c" * 160,
            },
        ).status_code
        == 422
    )


def test_wifi_persistence_qr_and_no_payable_work(fixture):
    owner = fixture["clients"]["manager"]
    bid = fixture["branch"]
    path = f"/api/v1/branches/{bid}/attendance-setup"
    setup = owner.get(path).json()
    assert setup["url"] == f"http://localhost:5173/attendance#branch={bid}"
    assert b"<svg" in base64.b64decode(setup["image"].split(",")[1])
    saved = owner.put(
        path, json={"wifi_ssid": "KHub-Staff", "version": setup["version"]}
    )
    assert saved.status_code == 200, saved.text
    assert owner.get(path).json()["wifi_ssid"] == "KHub-Staff"
    row = next(x for x in owner.get("/api/v1/branches").json() if x["id"] == bid)
    assert row["wifi_configured"] is True
    employee_row = next(
        x
        for x in fixture["clients"]["alice"].get("/api/v1/branches").json()
        if x["id"] == bid
    )
    assert employee_row["wifi_configured"] is None
    assert "wifi_ssid" not in employee_row
    assert (
        owner.put(
            path, json={"wifi_ssid": "Overwrite", "version": setup["version"]}
        ).status_code
        == 409
    )
    checked = owner.get(path + "/check").json()
    assert checked["api_connected"] is True and checked["wifi_configured"] is True
    assert checked["automatic_checkin_enabled"] is False
    with SessionLocal() as db:
        # Diagnostics must never manufacture attendance corrections or payroll.
        assert db.scalar(select(func.count()).select_from(m.WorkCorrection)) == 0
        assert db.get(m.Branch, bid).wifi_ssid == "KHub-Staff"
        assert db.scalar(
            select(m.Audit).where(m.Audit.action == "branch.attendance_setup")
        )
    assert (
        owner.put(
            path, json={"wifi_ssid": "ứ" * 16, "version": saved.json()["version"]}
        ).status_code
        == 422
    )
    assert (
        owner.put(
            path, json={"wifi_ssid": "", "version": saved.json()["version"]}
        ).status_code
        == 200
    )
    assert owner.get(path + "/check").json()["wifi_configured"] is False
    row = next(x for x in owner.get("/api/v1/branches").json() if x["id"] == bid)
    assert row["wifi_configured"] is False


def test_setup_permissions_and_revocation(fixture):
    owner, employee = fixture["clients"]["manager"], fixture["clients"]["alice"]
    bid = fixture["branch"]
    with SessionLocal.begin() as db:
        other = m.Branch(name="Foreign branch")
        db.add(other)
        db.flush()
        foreign = other.id
    for suffix in ["", "/check"]:
        assert (
            employee.get(f"/api/v1/branches/{bid}/attendance-setup{suffix}").status_code
            == 403
        )
        assert (
            owner.get(
                f"/api/v1/branches/{foreign}/attendance-setup{suffix}"
            ).status_code
            == 404
        )
    assert (
        owner.put(
            f"/api/v1/branches/{foreign}/attendance-setup",
            json={"wifi_ssid": "Intrusion", "version": 1},
        ).status_code
        == 404
    )
    assert (
        employee.put(
            f"/api/v1/branches/{bid}/attendance-setup",
            json={"wifi_ssid": "Intrusion", "version": 1},
        ).status_code
        == 403
    )
    with SessionLocal.begin() as db:
        db.delete(db.get(m.BranchOwnership, bid))
    assert owner.get(f"/api/v1/branches/{bid}/attendance-setup").status_code == 403


def test_two_setup_writers_cannot_overwrite_same_version(fixture):
    owner = fixture["clients"]["manager"]
    path = f"/api/v1/branches/{fixture['branch']}/attendance-setup"
    version = owner.get(path).json()["version"]

    def save(ssid):
        return owner.put(path, json={"wifi_ssid": ssid, "version": version}).status_code

    with ThreadPoolExecutor(max_workers=2) as pool:
        results = list(pool.map(save, ["Network A", "Network B"]))
    assert sorted(results) == [200, 409]


def test_wifi_mac_normalization_validation_and_legacy_preservation(fixture):
    owner = fixture["clients"]["manager"]
    path = f"/api/v1/branches/{fixture['branch']}/attendance-setup"
    version = owner.get(path).json()["version"]
    saved = owner.put(
        path,
        json={
            "version": version,
            "wifi_ssid": "Test Staff",
            "wifi_bssid": "02-aa-bb-cc-dd-ee",
        },
    )
    assert saved.status_code == 200
    assert saved.json()["wifi_bssid"] == "02:AA:BB:CC:DD:EE"
    read = owner.get(path).json()
    assert read["wifi_bssid"] == "02:AA:BB:CC:DD:EE"
    assert read["automatic_checkin_enabled"] is False
    for name, mac in [
        ("Test Staff", "invalid"),
        ("Test Staff", ""),
        ("", "02:AA:BB:CC:DD:EE"),
    ]:
        assert (
            owner.put(
                path,
                json={"version": read["version"], "wifi_ssid": name, "wifi_bssid": mac},
            ).status_code
            == 422
        )
    # The old SSID-only client preserves MAC when the network has not changed.
    legacy = owner.put(
        path, json={"version": read["version"], "wifi_ssid": "Test Staff"}
    )
    assert legacy.status_code == 200
    assert legacy.json()["wifi_bssid"] == read["wifi_bssid"]
    assert (
        owner.put(
            path,
            json={
                "version": version,
                "wifi_ssid": "Stale network",
                "wifi_bssid": "02:00:00:00:00:01",
            },
        ).status_code
        == 409
    )
    # Changing SSID via the older client clears its obsolete associated MAC.
    changed = owner.put(
        path, json={"version": legacy.json()["version"], "wifi_ssid": "Other Network"}
    )
    assert changed.status_code == 200 and changed.json()["wifi_bssid"] == ""
    cleared = owner.put(
        path,
        json={"version": changed.json()["version"], "wifi_ssid": "", "wifi_bssid": ""},
    )
    assert cleared.status_code == 200 and cleared.json()["wifi_bssid"] == ""
    with SessionLocal() as db:
        assert db.scalar(select(func.count()).select_from(m.AttendanceSession)) == 0
        assert db.scalar(select(func.count()).select_from(m.WorkCorrection)) == 0
        assert (
            db.scalar(
                select(func.count())
                .select_from(m.Notification)
                .where(m.Notification.message.like("Đã cập nhật WiFi%"))
            )
            == 4
        )
