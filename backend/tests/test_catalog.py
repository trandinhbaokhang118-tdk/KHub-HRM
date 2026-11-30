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
