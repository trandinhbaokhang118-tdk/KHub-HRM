from concurrent.futures import ThreadPoolExecutor

from fastapi.testclient import TestClient

from backend.app import models as m
from backend.app.db import SessionLocal
from backend.app.main import app
from conftest import post
from test_account_registration import ORIGIN, body, invite


def test_directory_filters_before_pagination_and_scope(paid_employee_capacity):
    fixture = paid_employee_capacity
    owner = fixture["clients"]["manager"]
    created = post(owner, "/employees", {"code": "NEW", "name": "New employee"})
    assert created.status_code == 201
    assert (
        owner.get("/api/v1/employees?active=true&has_account=false").json()["total"]
        == 1
    )
    assert (
        owner.get("/api/v1/employees?has_account=true&page_size=1").json()["total"] == 3
    )
    assert (
        len(owner.get("/api/v1/employees?has_account=true&page_size=1").json()["items"])
        == 1
    )
    skilled = owner.get(f"/api/v1/employees?skill_id={fixture['skill']}")
    assert skilled.status_code == 200 and skilled.json()["total"] == 3
    assert (
        owner.get(
            f"/api/v1/employees?skill_id={fixture['skill']}&has_account=false"
        ).json()["total"]
        == 0
    )
    archived = owner.delete(f"/api/v1/employees/{created.json()['id']}?version=1")
    assert archived.status_code == 200, archived.text
    assert owner.get("/api/v1/employees?active=false").json()["total"] == 1
    assert (
        owner.get("/api/v1/employees?active=true&has_account=false").json()["total"]
        == 0
    )
    with SessionLocal.begin() as db:
        branch = m.Branch(name="Foreign branch")
        db.add(branch)
        db.flush()
        skill = m.Skill(branch_id=branch.id, name="Private skill")
        db.add(skill)
        db.flush()
        foreign_skill = skill.id
    assert owner.get(f"/api/v1/employees?skill_id={foreign_skill}").status_code == 404
    assert (
        fixture["clients"]["alice"].get("/api/v1/employees?active=true").status_code
        == 403
    )


def test_invitation_revocation_scope_and_reissue(paid_employee_capacity):
    fixture = paid_employee_capacity
    eid, token = invite(fixture)
    owner, alice = fixture["clients"]["manager"], fixture["clients"]["alice"]
    path = f"/api/v1/employees/{eid}/account-invitation"
    assert alice.delete(path).status_code == 403
    result = owner.delete(path)
    assert result.status_code == 200 and result.json()["revoked"] == 1
    assert owner.delete(path).json()["revoked"] == 0
    with TestClient(app) as client:
        assert (
            client.post(
                "/api/v1/auth/register", json=body(token), headers=ORIGIN
            ).status_code
            == 422
        )
        issued = owner.post(path)
        assert issued.status_code == 201
        assert (
            client.post(
                "/api/v1/auth/register",
                json=body(issued.json()["invitation"]),
                headers=ORIGIN,
            ).status_code
            == 201
        )
    with SessionLocal.begin() as db:
        branch = m.Branch(name="Foreign")
        db.add(branch)
        db.flush()
        emp = m.Employee(branch_id=branch.id, name="Foreign", code="FOREIGN")
        db.add(emp)
        db.flush()
        foreign_id = emp.id
    assert (
        owner.delete(f"/api/v1/employees/{foreign_id}/account-invitation").status_code
        == 404
    )


def test_invitation_revoke_races_claim_atomically(paid_employee_capacity):
    fixture = paid_employee_capacity
    eid, token = invite(fixture)
    owner = fixture["clients"]["manager"]

    def claim():
        with TestClient(app) as client:
            return client.post(
                "/api/v1/auth/register", json=body(token), headers=ORIGIN
            ).status_code

    def revoke():
        response = owner.delete(f"/api/v1/employees/{eid}/account-invitation")
        assert response.status_code == 200
        return response.json()["revoked"]

    with ThreadPoolExecutor(max_workers=2) as pool:
        claimant, revoker = pool.submit(claim), pool.submit(revoke)
        claimed, revoked = claimant.result(), revoker.result()
    assert (claimed, revoked) in [(201, 0), (422, 1)]
    with SessionLocal() as db:
        assert bool(db.get(m.Employee, eid).user_id) == (claimed == 201)


def test_employee_advanced_filters_intersect_before_pagination(fixture):
    owner = fixture["clients"]["manager"]
    with SessionLocal.begin() as db:
        pos = m.CatalogEntry(
            branch_id=fixture["branch"], kind="position", name="Barista"
        )
        level = m.CatalogEntry(branch_id=fixture["branch"], kind="level", name="Junior")
        db.add_all([pos, level])
        db.flush()
        pos_id, level_id = pos.id, level.id
        for index, eid in enumerate(fixture["employees"]):
            emp = db.get(m.Employee, eid)
            emp.position_id, emp.level_id = pos_id, level_id
            emp.employment_status = "permanent" if index < 2 else "probation"
            emp.profile_data = {
                "work_form": "PARTTIME" if index < 2 else "FULLTIME",
                "birth_date": "2000-01-02" if index < 2 else "2001-01-02",
            }
        foreign = m.Branch(name="Foreign filter")
        db.add(foreign)
        db.flush()
        entry = m.CatalogEntry(branch_id=foreign.id, kind="position", name="Foreign")
        db.add(entry)
        db.flush()
        foreign_id = entry.id
    query = f"position_id={pos_id}&level_id={level_id}&work_form=PARTTIME&birth_date=2000-01-02&employment_status=permanent&active=true&page_size=1"
    response = owner.get(f"/api/v1/employees?{query}")
    assert response.status_code == 200, response.text
    assert response.json()["total"] == 2 and len(response.json()["items"]) == 1
    assert owner.get(f"/api/v1/employees?{query}&q=nonexistent").json()["total"] == 0
    assert owner.get("/api/v1/employees?birth_date=2000-99-99").status_code == 422
    assert owner.get("/api/v1/employees?work_form=invalid").status_code == 422
    assert owner.get(f"/api/v1/employees?position_id={level_id}").status_code == 422
    assert owner.get(f"/api/v1/employees?position_id={foreign_id}").status_code == 404
    assert (
        fixture["clients"]["alice"].get(f"/api/v1/employees?{query}").status_code == 403
    )


def test_only_claimed_invitations_enter_directory(paid_employee_capacity):
    owner = paid_employee_capacity["clients"]["manager"]
    eid, token = invite(paid_employee_capacity)
    base = "/api/v1/employees?page_size=1&q=Invited"

    def check(joined):
        for params, visible in (
            ("directory=true", joined),
            ("directory=true&has_account=true", joined),
            ("has_account=false&purpose=employees.invite", not joined),
        ):
            result = owner.get(f"{base}&{params}").json()
            assert result["total"] == int(visible)
            assert [e["id"] for e in result["items"]] == ([eid] if visible else [])

    check(False)
    with TestClient(app, headers=ORIGIN) as client:
        response = client.post("/api/v1/auth/register", json=body(token))
        assert response.status_code == 201, response.text
    check(True)
