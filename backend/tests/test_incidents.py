from concurrent.futures import ThreadPoolExecutor
import pytest
from sqlalchemy import text
from sqlalchemy.exc import DBAPIError
from backend.app.db import engine
from backend.app.db import SessionLocal
from backend.app import models as m
from conftest import post


def report(f):
    response = post(
        f["clients"]["manager"],
        "/incidents",
        dict(
            employee_id=f["employees"][0],
            title="Test incident",
            description="Witnessed incident for isolated test",
            occurred_at="2025-01-01T10:00:00+07:00",
            estimated_vnd=100000,
        ),
    )
    assert response.status_code == 201, response.text
    return response.json()


def act(f, item, action, who="manager", **values):
    return post(
        f["clients"][who],
        f"/incidents/{item['id']}/actions/{action}",
        dict(
            version=item["version"],
            reason="Independently documented test decision",
            **values,
        ),
    )


def proposed(f):
    item = report(f)
    item = act(f, item, "request_response").json()
    item = act(f, item, "respond", "alice").json()
    return act(f, item, "propose", verified_vnd=80000, proposed_vnd=50000).json()


def test_incident_privacy_review_dispute_and_no_payroll(fixture):
    f = fixture
    item = report(f)
    assert f["clients"]["bob"].get("/api/v1/incidents").json()["total"] == 0
    assert act(f, item, "respond", "bob").status_code == 404
    assert act(f, item, "propose", "alice").status_code == 403
    assert post(f["clients"]["alice"], "/incidents", {}).status_code in (403, 422)
    assert act(f, item, "accept", "alice").status_code == 409
    waiting = act(f, item, "request_response").json()
    assert act(f, item, "request_response").status_code == 409
    response = act(f, waiting, "respond", "alice").json()
    assert (
        act(f, response, "propose", verified_vnd=100, proposed_vnd=101).status_code
        == 422
    )
    proposal = act(
        f, response, "propose", verified_vnd=80000, proposed_vnd=50000
    ).json()
    dispute = act(f, proposal, "dispute", "alice").json()
    receipt = dict(amount_vnd=1, reference="test-receipt")
    assert (
        post(
            f["clients"]["manager"], f"/incidents/{item['id']}/collections", receipt
        ).status_code
        == 409
    )
    final = act(f, dispute, "no_liability").json()
    assert final["agreed_vnd"] == 0
    assert act(f, final, "request_response").status_code == 409
    with engine.connect() as c:
        assert c.scalar(text("SELECT count(*) FROM payroll_payments")) == 0
        assert c.scalar(text("SELECT count(*) FROM payrolls")) == 0


def test_collection_idempotency_race_and_immutable(fixture):
    f = fixture
    item = proposed(f)
    item = act(f, item, "accept", "alice").json()
    path = f"/incidents/{item['id']}/collections"
    owner = f["clients"]["manager"]
    data = dict(amount_vnd=30000, reference="receipt-A")
    assert post(owner, path, data, key="receipt-key-a").status_code == 201
    assert post(owner, path, data, key="receipt-key-a").status_code == 201
    assert (
        post(
            owner, path, dict(amount_vnd=1, reference="changed"), key="receipt-key-a"
        ).status_code
        == 409
    )
    assert post(owner, path, data, key="different-key-a").status_code == 409
    with ThreadPoolExecutor(max_workers=2) as pool:
        results = list(
            pool.map(
                lambda ref: post(
                    owner, path, dict(amount_vnd=20000, reference=ref)
                ).status_code,
                ["receipt-B", "receipt-C"],
            )
        )
    assert sorted(results) == [201, 409]
    assert post(f["clients"]["alice"], path, data).status_code == 403
    with pytest.raises(DBAPIError), engine.begin() as c:
        c.execute(text("UPDATE incident_collections SET amount_vnd=1"))
    with pytest.raises(DBAPIError), engine.begin() as c:
        c.execute(text("DELETE FROM incident_events"))
    with pytest.raises(DBAPIError), engine.begin() as c:
        c.execute(
            text(
                "INSERT INTO incident_collections(id,incident_id,recorded_by,amount_vnd,reference,idempotency_key,created_at) SELECT 'bypass',id,created_by,1,'bypass','bypass',now() FROM incidents LIMIT 1"
            )
        )


def test_incident_cross_branch_hidden_and_no_self_report(fixture):
    f = fixture
    owner = f["clients"]["manager"]
    with SessionLocal.begin() as db:
        other = m.Branch(name="Isolated other branch")
        db.add(other)
        db.flush()
        item = m.Incident(
            branch_id=other.id,
            employee_id=f["employees"][0],
            created_by=f["users"][0],
            title="Other scope",
            description="Cross branch fixture, not real data",
            occurred_at=m.now(),
            estimated_vnd=0,
        )
        db.add(item)
        db.flush()
        iid = item.id
    assert owner.get("/api/v1/incidents").json()["total"] == 0
    assert (
        post(
            owner,
            f"/incidents/{iid}/actions/request_response",
            dict(version=1, reason="Cross branch must be hidden"),
        ).status_code
        == 404
    )
    assert (
        post(
            owner,
            f"/incidents/{iid}/collections",
            dict(amount_vnd=1, reference="test-other"),
        ).status_code
        == 404
    )
