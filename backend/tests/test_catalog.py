import pytest
from sqlalchemy import text
from sqlalchemy.exc import DBAPIError
from backend.app import models as m
from backend.app.db import SessionLocal
from conftest import post


def create(f, kind, name):
    response = post(
        f["clients"]["manager"],
        "/catalog",
        {"kind": kind, "name": name, "description": "Danh mục có phạm vi cơ sở"},
    )
    assert response.status_code == 201, response.text
    return response.json()


def edit(f, row, **extra):
    return f["clients"]["manager"].put(
        f"/api/v1/catalog/{row['id']}",
        json={
            "kind": row["kind"],
            "name": row["name"],
            "description": row["description"],
            "active": row["active"],
            "version": row["version"],
            "reason": "Cập nhật danh mục theo kiểm tra",
            **extra,
        },
    )


def classify(f, eid, version, **extra):
    return f["clients"]["manager"].put(
        f"/api/v1/catalog/employees/{eid}",
        json={"version": version, "reason": "Phân loại hồ sơ nhân viên", **extra},
    )


def test_catalog_references_archive_rename_stale_and_audit(fixture):
    f = fixture
    position = create(f, "position", "Phục vụ")
    level = create(f, "level", "Bậc một")
    area = create(f, "area", "Tầng một")
    eid = f["employees"][0]
    assigned = classify(
        f, eid, 1, position_id=position["id"], level_id=level["id"], area_id=area["id"]
    )
    assert assigned.status_code == 200, assigned.text
    assert assigned.json()["position"] == "Phục vụ"
    filtered = (
        f["clients"]["manager"]
        .get(f"/api/v1/employees?catalog_id={level['id']}")
        .json()
    )
    assert filtered["total"] == 1 and filtered["items"][0]["id"] == eid
    assert classify(f, eid, 1, position_id=position["id"]).status_code == 409
    assert edit(f, position, name="Trưởng phục vụ").status_code == 200
    response = (
        f["clients"]["manager"].get("/api/v1/employees?q=Alice").json()["items"][0]
    )
    assert response["position"] == "Trưởng phục vụ" and response["version"] == 3
    archived = edit(f, level, active=False)
    assert archived.status_code == 200
    assert archived.json()["employee_count"] == 1
    # Keep existing archived reference, but never assign it to someone new.
    assert (
        classify(
            f,
            eid,
            3,
            position_id=position["id"],
            level_id=level["id"],
            area_id=area["id"],
        ).status_code
        == 200
    )
    assert classify(f, f["employees"][1], 1, level_id=level["id"]).status_code == 422
    assert classify(f, f["employees"][1], 1, level_id=area["id"]).status_code == 422
    history = (
        f["clients"]["manager"].get(f"/api/v1/employees/{eid}/profile-history").json()
    )
    assert any(event["after"]["position"] == "Trưởng phục vụ" for event in history)
    duplicate = post(
        f["clients"]["manager"], "/catalog", {"kind": "area", "name": "tầng một"}
    )
    assert duplicate.status_code == 409


def test_catalog_scope_database_guard_and_free_text_clear(fixture):
    f = fixture
    row = create(f, "position", "Phục vụ")
    eid = f["employees"][0]
    assert classify(f, eid, 1, position_id=row["id"]).status_code == 200
    owner = f["clients"]["manager"]
    emp = owner.get("/api/v1/employees?q=Alice").json()["items"][0]
    response = owner.patch(
        f"/api/v1/employees/{eid}",
        json={
            "code": emp["code"],
            "name": emp["name"],
            "position": "Chức vụ khác",
            "weekly_minutes": emp["weekly_minutes"],
            "target_minutes": emp["target_minutes"],
            "skills": emp["skills"],
            "active": emp["active"],
            "version": emp["version"],
        },
    )
    assert response.status_code == 200, response.text
    assert response.json()["position_id"] is None
    assert f["clients"]["alice"].get("/api/v1/catalog?kind=position").status_code == 403
    assert (
        post(
            f["clients"]["alice"], "/catalog", {"kind": "area", "name": "Denied"}
        ).status_code
        == 403
    )
    with SessionLocal.begin() as db:
        branch = m.Branch(name="Foreign catalog")
        db.add(branch)
        db.flush()
        foreign = m.CatalogEntry(
            branch_id=branch.id, kind="area", name="Foreign", description=""
        )
        db.add(foreign)
        db.flush()
        foreign_id = foreign.id
    assert (
        classify(f, eid, response.json()["version"], area_id=foreign_id).status_code
        == 404
    )
    with SessionLocal() as db:
        with pytest.raises(DBAPIError):
            db.execute(
                text("UPDATE employees SET area_id=:cid WHERE id=:eid"),
                {"cid": foreign_id, "eid": eid},
            )
            db.commit()
        db.rollback()


def test_positions_filter_pagination_and_permissions_template(fixture):
    f = fixture
    owner = f["clients"]["manager"]
    response = post(
        owner,
        "/catalog",
        {
            "kind": "position",
            "name": "Trưởng ca",
            "active": True,
            "permissions": ["tasks.write"],
        },
    )
    assert response.status_code == 201, response.text
    row = response.json()
    role = row["access_role"]
    # Omitting the template payload cannot silently leave grants active on archive.
    assert edit(f, row, active=False).status_code == 409
    assert set(role["permissions"]) == {"tasks.write", "tasks.read", "employees.read"}
    # Classifying a profile cannot grant account permissions.
    assert classify(f, f["employees"][0], 1, position_id=row["id"]).status_code == 200
    assert (
        "tasks.write"
        not in f["clients"]["alice"].get("/api/v1/me").json()["permissions"]
    )
    user_id = f["clients"]["alice"].get("/api/v1/me").json()["id"]
    grant = post(
        owner,
        "/access/grants",
        {
            "user_id": user_id,
            "role_id": role["id"],
            "reason": "Cấp quyền trưởng ca hợp lệ",
        },
    )
    assert grant.status_code == 201, grant.text
    assert (
        "tasks.write" in f["clients"]["alice"].get("/api/v1/me").json()["permissions"]
    )
    # Role edited elsewhere must not be overwritten by a stale position form.
    change = owner.put(
        f"/api/v1/access/roles/{role['id']}",
        json={
            "name": role["name"],
            "description": "",
            "permissions": ["tasks.read"],
            "version": role["version"],
            "active": True,
            "reason": "Điều chỉnh quyền trực tiếp",
        },
    )
    assert change.status_code == 200, change.text
    stale = edit(f, row, permissions=["tasks.write"], role_version=role["version"])
    assert stale.status_code == 409
    archived = edit(
        f, row, active=False, permissions=[], role_version=change.json()["version"]
    )
    assert archived.status_code == 200, archived.text
    assert not archived.json()["access_role"]["active"]
    assert (
        "tasks.read"
        not in f["clients"]["alice"].get("/api/v1/me").json()["permissions"]
    )
    inactive = owner.get(
        "/api/v1/catalog?kind=position&active=false&page_size=1"
    ).json()
    assert inactive["total"] == 1 and inactive["items"][0]["id"] == row["id"]
    assert owner.get("/api/v1/catalog?kind=position&active=true").json()["total"] == 0
    denied = post(
        owner,
        "/catalog",
        {"kind": "position", "name": "Sai quyền", "permissions": ["admin.write"]},
    )
    assert denied.status_code == 422
    assert owner.get("/api/v1/catalog?kind=position&q=Sai").json()["total"] == 0


def test_position_delete_copy_scope_and_used_guard(fixture):
    f = fixture
    owner = f["clients"]["manager"]
    first = create(f, "position", "Phụ bếp")
    assert classify(f, f["employees"][0], 1, position_id=first["id"]).status_code == 200

    def remove(row, client=owner, **extra):
        return client.request(
            "DELETE",
            f"/api/v1/catalog/{row['id']}",
            json={"version": row["version"], "reason": "Xóa chức vụ kiểm thử", **extra},
        )

    assert remove(first).status_code == 409
    assert remove(first, f["clients"]["alice"]).status_code == 403
    copy = post(
        owner,
        "/catalog",
        {
            "kind": "position",
            "name": "Phụ bếp bản sao",
            "permissions": ["tasks.read"],
            "active": False,
        },
    ).json()
    assert copy["id"] != first["id"] and not copy["active"]
    assert remove(copy, version=2).status_code == 409
    removed = remove(copy)
    assert removed.status_code == 200, removed.text
    archived_roles = owner.get("/api/v1/access/roles").json()
    assert archived_roles["total"] == 1
    assert not archived_roles["items"][0]["active"]
    with SessionLocal.begin() as db:
        branch = m.Branch(name="Other branch positions")
        db.add(branch)
        db.flush()
        foreign = m.CatalogEntry(branch_id=branch.id, kind="position", name="Foreign")
        db.add(foreign)
        db.flush()
        foreign_id = foreign.id
    assert remove({"id": foreign_id, "version": 1}).status_code == 404
    assert (
        owner.get("/api/v1/catalog?kind=position&page_size=1&page=1").json()["total"]
        == 1
    )
    assert (
        owner.get("/api/v1/catalog?kind=position&page_size=1&page=2").json()["items"]
        == []
    )


def test_position_concurrent_versions_and_role_history_guard(fixture):
    from concurrent.futures import ThreadPoolExecutor
    from threading import Barrier
    from starlette.testclient import TestClient
    from backend.app.main import app

    f = fixture
    owner = f["clients"]["manager"]
    row = post(
        owner,
        "/catalog",
        {
            "kind": "position",
            "name": "Trưởng ca race",
            "permissions": ["tasks.read"],
        },
    ).json()
    barrier = Barrier(2)

    def update(index):
        with TestClient(app) as client:
            client.cookies.update(owner.cookies)
            client.headers["Authorization"] = owner.headers["Authorization"]
            client.headers["Origin"] = owner.headers["Origin"]
            barrier.wait(timeout=10)
            return client.put(
                f"/api/v1/catalog/{row['id']}",
                json={
                    "kind": "position",
                    "name": row["name"],
                    "description": f"Race request {index}",
                    "active": True,
                    "version": row["version"],
                    "role_version": row["access_role"]["version"],
                    "permissions": ["tasks.read"],
                    "reason": "Kiểm tra tranh chấp phiên bản",
                },
            ).status_code

    with ThreadPoolExecutor(max_workers=2) as pool:
        assert sorted(pool.map(update, (1, 2))) == [200, 409]
    current = owner.get("/api/v1/catalog?kind=position").json()["items"][0]
    assert current["version"] == 2 and current["access_role"]["version"] == 2
    uid = f["clients"]["alice"].get("/api/v1/me").json()["id"]
    grant = post(
        owner,
        "/access/grants",
        {
            "user_id": uid,
            "role_id": current["access_role"]["id"],
            "reason": "Cấp quyền để xác minh lịch sử",
        },
    )
    assert grant.status_code == 201, grant.text
    result = owner.request(
        "DELETE",
        f"/api/v1/catalog/{row['id']}",
        json={
            "version": current["version"],
            "reason": "Không xóa chức vụ có grant",
        },
    )
    assert result.status_code == 409
