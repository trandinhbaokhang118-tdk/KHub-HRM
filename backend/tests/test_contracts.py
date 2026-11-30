from concurrent.futures import ThreadPoolExecutor

import pytest
from sqlalchemy import select, text
from sqlalchemy.exc import DBAPIError

from backend.app import models as m
from backend.app.db import SessionLocal
from conftest import post


def create_contract(info, **overrides):
    owner = info["clients"]["manager"]
    data = {
        "employee_id": info["employees"][0],
        "kind": "main",
        "title": "Hợp đồng kiểm thử",
        "body": "Nội dung do chủ cơ sở nhập, dữ liệu kiểm thử.",
        "start_at": "2030-01-01T00:00:00+07:00",
        "end_at": "2031-01-01T00:00:00+07:00",
        **overrides,
    }
    result = post(owner, "/contracts", data)
    assert result.status_code == 201, result.text
    return result.json(), data


def decision(version):
    return {"version": version, "reason": "Đã kiểm tra nội dung và ngày hiệu lực"}


def test_private_versions_publish_history_export_and_notification(fixture):
    owner, alice, bob = [
        fixture["clients"][name] for name in ("manager", "alice", "bob")
    ]
    row, data = create_contract(fixture)
    cid = row["id"]
    assert alice.get("/api/v1/contracts").json()["total"] == 0
    assert alice.get(f"/api/v1/contracts/{cid}").status_code == 404
    assert alice.get(f"/api/v1/contracts/{cid}/versions/1/export").status_code == 404
    assert post(alice, f"/contracts/{cid}/publish", decision(1)).status_code == 403
    published = post(owner, f"/contracts/{cid}/publish", decision(1))
    assert published.status_code == 200, published.text
    assert alice.get("/api/v1/contracts").json()["total"] == 1
    assert bob.get("/api/v1/contracts").json()["total"] == 0
    assert bob.get(f"/api/v1/contracts/{cid}/versions/1/export").status_code == 404
    exported = alice.get(f"/api/v1/contracts/{cid}/versions/1/export")
    assert exported.status_code == 200 and data["body"] in exported.json()["content"]
    assert exported.headers["cache-control"] == "no-store"
    assert any(
        "Hợp đồng" in item["message"]
        for item in alice.get("/api/v1/notifications").json()
    )
    revised = post(
        owner,
        f"/contracts/{cid}/revisions",
        {key: data[key] for key in ("title", "start_at", "end_at")}
        | {
            "version": 2,
            "body": "Nội dung bản nháp riêng",
            "reason": "Điều chỉnh theo thỏa thuận",
        },
    )
    assert revised.status_code == 200, revised.text
    detail = alice.get(f"/api/v1/contracts/{cid}").json()
    assert [x["revision"] for x in detail["revisions"]] == [1]
    assert alice.get(f"/api/v1/contracts/{cid}/versions/2/export").status_code == 404
    assert post(owner, f"/contracts/{cid}/publish", decision(2)).status_code == 409
    assert post(owner, f"/contracts/{cid}/publish", decision(3)).status_code == 200
    detail = alice.get(f"/api/v1/contracts/{cid}").json()
    assert [x["revision"] for x in detail["revisions"]] == [2, 1]
    assert (
        alice.get(f"/api/v1/contracts/{cid}/versions/1/export").json()
        == exported.json()
    )
    # Delegated management does not grant access to another employee's contracts.
    grant = f"/api/v1/branches/{fixture['branch']}/managements/{fixture['users'][2]}"
    assert owner.put(grant, json={"active": True, "version": 0}).status_code == 200
    assert bob.get(f"/api/v1/contracts/{cid}").status_code == 404
    assert bob.get("/api/v1/contract-templates").status_code == 403


def test_templates_immutable_revisions_and_parent_rules(fixture):
    owner = fixture["clients"]["manager"]
    template = post(
        owner,
        "/contract-templates",
        {"kind": "main", "title": "Mẫu kiểm thử", "body": "Bản gốc do chủ cơ sở nhập"},
    )
    assert template.status_code == 201, template.text
    tid = template.json()["id"]
    row, data = create_contract(
        fixture, body=None, template_revision_id=template.json()["revision_id"]
    )
    assert (
        owner.get(f"/api/v1/contracts/{row['id']}/versions/1/export")
        .json()["content"]
        .endswith("Bản gốc do chủ cơ sở nhập")
    )
    changed = owner.put(
        f"/api/v1/contract-templates/{tid}",
        json={"version": 1, "active": False, "title": "Mẫu sửa", "body": "Bản mới"},
    )
    assert changed.status_code == 200
    versions = owner.get(f"/api/v1/contract-templates/{tid}/versions").json()
    assert len(versions) == 2 and versions[1]["body"] == "Bản gốc do chủ cơ sở nhập"
    with SessionLocal() as db:
        revision = db.scalar(
            select(m.ContractRevision).where(
                m.ContractRevision.contract_id == row["id"]
            )
        )
        revision_id = revision.id
    for table, rid in (
        ("contract_revisions", revision_id),
        ("contract_template_revisions", template.json()["revision_id"]),
    ):
        with pytest.raises(DBAPIError), SessionLocal.begin() as db:
            db.execute(
                text(f"UPDATE {table} SET body='tamper' WHERE id=:id"), {"id": rid}
            )
        with pytest.raises(DBAPIError), SessionLocal.begin() as db:
            db.execute(text(f"DELETE FROM {table} WHERE id=:id"), {"id": rid})
    addon, _ = create_contract(
        fixture,
        kind="addendum",
        parent_id=row["id"],
        start_at="2030-02-01T00:00:00+07:00",
    )
    assert (
        post(owner, f"/contracts/{addon['id']}/publish", decision(1)).status_code == 409
    )
    assert (
        post(owner, f"/contracts/{row['id']}/publish", decision(1)).status_code == 200
    )
    assert (
        post(owner, f"/contracts/{addon['id']}/publish", decision(1)).status_code == 200
    )
    assert post(owner, f"/contracts/{row['id']}/end", decision(2)).status_code == 409
    assert post(owner, f"/contracts/{addon['id']}/end", decision(2)).status_code == 200
    assert post(owner, f"/contracts/{row['id']}/end", decision(2)).status_code == 200
    assert fixture["clients"]["alice"].get("/api/v1/contracts").json()["total"] == 2


def test_concurrent_publication_and_foreign_scope(fixture):
    owner = fixture["clients"]["manager"]
    row, data = create_contract(fixture)
    with ThreadPoolExecutor(max_workers=2) as pool:
        responses = list(
            pool.map(
                lambda _: post(
                    owner, f"/contracts/{row['id']}/publish", decision(1)
                ).status_code,
                (0, 1),
            )
        )
    assert sorted(responses) == [200, 409]
    with SessionLocal.begin() as db:
        foreign = m.Branch(name="Other tenant")
        db.add(foreign)
        db.flush()
        emp = m.Employee(branch_id=foreign.id, code="OTHER", name="Other")
        db.add(emp)
        db.flush()
        eid = emp.id
    assert post(owner, "/contracts", data | {"employee_id": eid}).status_code == 404
    with SessionLocal.begin() as db:
        db.get(m.User, fixture["users"][3]).role = "admin"
    assert fixture["clients"]["eve"].get("/api/v1/contracts").status_code == 403
