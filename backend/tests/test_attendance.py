from concurrent.futures import ThreadPoolExecutor
import pytest
from fastapi.testclient import TestClient
from sqlalchemy import text, select
from sqlalchemy.exc import DBAPIError, IntegrityError
from conftest import post
from backend.app import models as m
from backend.app.db import SessionLocal
from backend.app.main import app


def payload(start="2025-01-31T23:00:00+07:00", end="2025-02-01T02:00:00+07:00"):
    return dict(
        start_at=start, end_at=end, reason="Forgot check-in; supervisor witnessed work."
    )


def test_work_scope_self_approval_and_state(fixture):
    alice, bob, owner = [fixture["clients"][x] for x in ("alice", "bob", "manager")]
    response = post(alice, "/attendance/corrections", payload())
    assert response.status_code == 201, response.text
    item = response.json()
    decision = dict(version=1, reason="Independent work evidence checked.")
    assert post(owner, "/attendance/corrections", payload()).status_code == 403
    assert bob.get("/api/v1/attendance/corrections").json()["total"] == 0
    assert (
        post(bob, f"/attendance/corrections/{item['id']}/cancel", decision).status_code
        == 404
    )
    # A delegated manager still cannot approve own work.
    with SessionLocal.begin() as db:
        db.add(
            m.BranchManagement(
                branch_id=fixture["branch"],
                user_id=fixture["users"][1],
                granted_by=fixture["users"][0],
            )
        )
    assert (
        post(
            alice, f"/attendance/corrections/{item['id']}/approve", decision
        ).status_code
        == 403
    )
    result = post(owner, f"/attendance/corrections/{item['id']}/approve", decision)
    assert result.status_code == 200, result.text
    assert result.json()["status"] == "approved"
    assert len(result.json()["history"]) == 2
    assert (
        post(
            owner, f"/attendance/corrections/{item['id']}/approve", decision
        ).status_code
        == 409
    )
    assert post(alice, "/attendance/corrections", payload()).status_code == 409
    # Remove the management grant before testing ordinary-employee object scope.
    with SessionLocal.begin() as db:
        db.get(
            m.BranchManagement, (fixture["branch"], fixture["users"][1])
        ).active = False
    own = alice.get("/api/v1/attendance/work?month=2025-01").json()
    assert own["seconds"] == 3600
    assert (
        alice.get(
            f"/api/v1/attendance/work?month=2025-01&employee_id={fixture['employees'][1]}"
        ).status_code
        == 404
    )
    assert bob.get("/api/v1/attendance/work?month=2025-01").json()["seconds"] == 0
    with SessionLocal.begin() as db:
        foreign = m.Branch(name="Other tenant")
        db.add(foreign)
        db.flush()
        fid = foreign.id
    owner.headers["X-Branch-ID"] = fid
    assert owner.get("/api/v1/attendance/corrections").status_code == 403


def test_overnight_break_and_month_split(fixture):
    alice, owner = fixture["clients"]["alice"], fixture["clients"]["manager"]
    data = {
        **payload(),
        "break_start": "2025-01-31T23:30:00+07:00",
        "break_end": "2025-02-01T00:30:00+07:00",
    }
    item = post(alice, "/attendance/corrections", data).json()
    assert item["seconds"] == 7200
    assert (
        post(
            owner,
            f"/attendance/corrections/{item['id']}/approve",
            dict(version=1, reason="Break interval confirmed by supervisor."),
        ).status_code
        == 200
    )
    jan = alice.get("/api/v1/attendance/work?month=2025-01").json()
    feb = alice.get("/api/v1/attendance/work?month=2025-02").json()
    assert jan["days"][0]["day"] == "2025-01-31"
    assert jan["seconds"] == 1800
    assert feb["seconds"] == 5400
    assert jan["seconds"] + feb["seconds"] == item["seconds"]
    # A half-open adjacent interval is permitted.
    assert (
        post(
            alice,
            "/attendance/corrections",
            payload("2025-02-01T02:00:00+07:00", "2025-02-01T03:00:00+07:00"),
        ).status_code
        == 201
    )
    assert alice.get("/api/v1/attendance/work?month=2025-13").status_code == 422


def test_invalid_times_and_rejected_resubmission(fixture):
    alice, owner = fixture["clients"]["alice"], fixture["clients"]["manager"]
    for data in [
        payload("2025-01-01T08:00:00", "2025-01-01T09:00:00"),
        payload("2030-01-01T08:00:00Z", "2030-01-01T09:00:00Z"),
        payload("2025-01-01T09:00:00Z", "2025-01-01T08:00:00Z"),
        {**payload(), "break_start": "2025-01-31T23:30:00+07:00"},
        {
            **payload(),
            "break_start": "2025-01-31T22:00:00+07:00",
            "break_end": "2025-02-01T00:00:00+07:00",
        },
    ]:
        assert post(alice, "/attendance/corrections", data).status_code == 422
    item = post(alice, "/attendance/corrections", payload()).json()
    result = post(
        owner,
        f"/attendance/corrections/{item['id']}/reject",
        dict(version=1, reason="Evidence does not establish work performed."),
    )
    assert result.status_code == 200
    assert alice.get("/api/v1/attendance/work?month=2025-01").json()["seconds"] == 0
    replacement = post(alice, "/attendance/corrections", payload()).json()
    assert (
        post(
            alice,
            f"/attendance/corrections/{replacement['id']}/cancel",
            dict(version=1, reason="Cancel to supply additional evidence."),
        ).status_code
        == 200
    )


def test_concurrent_approval_and_immutable_evidence(fixture):
    alice, owner = fixture["clients"]["alice"], fixture["clients"]["manager"]
    item = post(alice, "/attendance/corrections", payload()).json()
    headers = {
        "Authorization": owner.headers["Authorization"],
        "Origin": "http://localhost:5173",
    }

    def approve(_):
        with TestClient(app) as client:
            client.headers.update(headers)
            return post(
                client,
                f"/attendance/corrections/{item['id']}/approve",
                dict(version=1, reason="Independent evidence approval race test."),
            ).status_code

    with ThreadPoolExecutor(max_workers=2) as pool:
        assert sorted(pool.map(approve, range(2))) == [200, 409]
    with SessionLocal() as db:
        rows = db.scalars(select(m.ApprovedWork)).all()
        assert len(rows) == 1
        work_id = rows[0].id
        with pytest.raises(DBAPIError):
            db.execute(
                text(
                    "UPDATE approved_work SET end_at=end_at+interval '1 hour' WHERE id=:id"
                ),
                {"id": work_id},
            )
            db.commit()
        db.rollback()
        with pytest.raises(DBAPIError):
            db.execute(
                text("DELETE FROM work_decisions WHERE correction_id=:id"),
                {"id": item["id"]},
            )
            db.commit()
        db.rollback()
        # Even bypassing the service cannot insert overlapping approved work.
        source = db.get(m.WorkCorrection, item["id"])
        duplicate = m.WorkCorrection(
            branch_id=source.branch_id,
            employee_id=source.employee_id,
            start_at=source.start_at,
            end_at=source.end_at,
            reason="Direct duplicate constraint test.",
        )
        db.add(duplicate)
        db.flush()
        db.add(
            m.ApprovedWork(
                branch_id=source.branch_id,
                employee_id=source.employee_id,
                correction_id=duplicate.id,
                start_at=source.start_at,
                end_at=source.end_at,
                approved_by=fixture["users"][0],
            )
        )
        with pytest.raises(IntegrityError):
            db.flush()
        db.rollback()
