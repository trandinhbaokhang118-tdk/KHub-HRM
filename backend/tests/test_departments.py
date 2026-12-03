from conftest import post
from backend.app import models as m
from backend.app.db import SessionLocal


def test_department_details_permissions_and_templates(fixture):
    owner = fixture["clients"]["manager"]
    employee = fixture["clients"]["alice"]
    payload = {"name": "Service team", "description": "Front of house", "active": False}
    assert employee.post("/api/v1/departments", json=payload).status_code == 403
    item = post(owner, "/departments", payload).json()
    assert item["description"] == payload["description"] and item["active"] is False
    edit = {
        **payload,
        "active": True,
        "description": "Updated description",
        "version": item["version"],
    }
    response = owner.put(f"/api/v1/departments/{item['id']}", json=edit)
    assert response.status_code == 200
    assert response.json()["description"] == edit["description"]
    assert owner.put(f"/api/v1/departments/{item['id']}", json=edit).status_code == 409
    assert (
        employee.put(
            f"/api/v1/departments/{item['id']}", json={**edit, "version": 2}
        ).status_code
        == 403
    )
    with SessionLocal.begin() as db:
        org = m.Organization(owner_id=fixture["users"][2], name="Other organization")
        db.add(org)
        db.flush()
        foreign = m.Department(organization_id=org.id, name="Private team")
        db.add(foreign)
        db.flush()
        foreign_id = foreign.id
    assert owner.put(f"/api/v1/departments/{foreign_id}", json=edit).status_code == 404
    listing = owner.get("/api/v1/departments").json()
    assert not any(d["id"] == foreign_id for d in listing)
    assert (
        next(d for d in listing if d["id"] == item["id"])["description"]
        == edit["description"]
    )
    templates = {"names": ["Bộ phận Kế toán", "Bộ phận Phục vụ"]}
    assert (
        employee.post("/api/v1/departments/templates", json=templates).status_code
        == 403
    )
    created = post(owner, "/departments/templates", templates).json()["items"]
    assert len(created) == 2
    assert post(owner, "/departments/templates", templates).json()["items"] == []
    assert (
        owner.post(
            "/api/v1/departments/templates", json={"names": ["Invalid template"]}
        ).status_code
        == 422
    )
    assert (
        owner.post("/api/v1/departments/templates", json={"names": []}).status_code
        == 422
    )
