from concurrent.futures import ThreadPoolExecutor

import pytest
from sqlalchemy import func, select, text
from sqlalchemy.exc import DBAPIError

from backend.app import models as m
from backend.app.db import SessionLocal
from conftest import post


def create(owner, kind="policy"):
    response = post(
        owner,
        "/internal-posts",
        {
            "kind": kind,
            "title": "Nội dung kiểm thử",
            "body": "Nội dung phiên bản đầu do quản lý nhập",
        },
    )
    assert response.status_code == 201, response.text
    return response.json()


def decision(version):
    return {"version": version, "reason": "Đã kiểm tra nội dung trước khi phát hành"}


def test_versions_read_race_stale_archive_and_private_history(fixture):
    owner, alice = fixture["clients"]["manager"], fixture["clients"]["alice"]
    row = create(owner)
    url = f"/internal-posts/{row['id']}"
    assert alice.get("/api/v1/internal-posts").json()["total"] == 0
    assert alice.get("/api/v1" + url).status_code == 404
    assert post(owner, url + "/publish", decision(1)).status_code == 200
    assert alice.get("/api/v1/internal-posts?kind=policy").json()["total"] == 1
    with ThreadPoolExecutor(max_workers=2) as pool:
        statuses = list(
            pool.map(
                lambda _: post(alice, url + "/read", {"revision": 1}).status_code,
                (0, 1),
            )
        )
    assert statuses == [200, 200]
    receipts = owner.get("/api/v1" + url + "/receipts").json()
    assert receipts["total"] == 3 and receipts["read"] == 1
    assert alice.get("/api/v1" + url + "/receipts").status_code == 403
    changed = owner.put(
        "/api/v1" + url,
        json={"version": 2, "title": "Nội dung mới", "body": "Bản nháp chưa được đọc"},
    )
    assert changed.status_code == 200
    own_detail = alice.get("/api/v1" + url).json()
    assert len(own_detail["revisions"]) == 1
    assert own_detail["revisions"][0]["revision"] == 1
    assert own_detail["events"] == []
    assert post(owner, url + "/publish", decision(3)).status_code == 200
    assert post(alice, url + "/read", {"revision": 1}).status_code == 409
    assert alice.get("/api/v1" + url).json()["acknowledged"] is False
    assert post(alice, url + "/read", {"revision": 2}).status_code == 200
    with SessionLocal() as db:
        assert db.scalar(select(func.count()).select_from(m.InternalRead)) == 2
        revision = db.scalar(
            select(m.InternalRevision).where(
                m.InternalRevision.post_id == row["id"],
                m.InternalRevision.revision == 1,
            )
        )
        version_id = revision.id
        receipt_id = db.scalar(
            select(m.InternalRead.id).where(m.InternalRead.revision_id == version_id)
        )
    for table, rid, column, value in (
        ("internal_revisions", version_id, "body", "tamper"),
        ("internal_reads", receipt_id, "user_id", fixture["users"][2]),
    ):
        with pytest.raises(DBAPIError), SessionLocal.begin() as db:
            db.execute(
                text(f"UPDATE {table} SET {column}=:value WHERE id=:id"),
                {"id": rid, "value": value},
            )
        with pytest.raises(DBAPIError), SessionLocal.begin() as db:
            db.execute(text(f"DELETE FROM {table} WHERE id=:id"), {"id": rid})
    assert post(owner, url + "/archive", decision(4)).status_code == 200
    assert alice.get("/api/v1" + url).status_code == 404
    assert post(alice, url + "/read", {"revision": 2}).status_code == 404
    assert post(owner, url + "/archive", decision(5)).status_code == 200
    detail = owner.get("/api/v1" + url).json()
    assert any(
        event["reason"] == decision(1)["reason"] and event["action"] == "publish"
        for event in detail["events"]
    )
    assert alice.get("/api/v1" + url).json()["acknowledged"] is True


def test_publish_race_branch_acl_and_live_management(fixture):
    owner, alice = fixture["clients"]["manager"], fixture["clients"]["alice"]
    row = create(owner, "bulletin")
    path = f"/internal-posts/{row['id']}/publish"
    with ThreadPoolExecutor(max_workers=2) as pool:
        assert sorted(
            pool.map(lambda _: post(owner, path, decision(1)).status_code, (0, 1))
        ) == [200, 409]
    assert (
        post(
            alice,
            "/internal-posts",
            {"kind": "policy", "title": "Forbidden", "body": "No"},
        ).status_code
        == 403
    )
    with SessionLocal.begin() as db:
        other = m.Branch(name="Private branch")
        db.add(other)
        db.flush()
        secret = m.InternalPost(branch_id=other.id, kind="policy")
        db.add(secret)
        db.flush()
        sid = secret.id
        db.add(
            m.InternalRevision(
                post_id=sid,
                revision=1,
                title="Private",
                body="Private content",
                actor_id=fixture["users"][0],
            )
        )
    assert owner.get(f"/api/v1/internal-posts/{sid}").status_code == 404
    assert post(owner, f"/internal-posts/{sid}/publish", decision(1)).status_code == 404
    grant = f"/api/v1/branches/{fixture['branch']}/managements/{fixture['users'][1]}"
    assert owner.put(grant, json={"active": True, "version": 0}).status_code == 200
    assert (
        post(
            alice,
            "/internal-posts",
            {"kind": "bulletin", "title": "Delegated", "body": "Allowed"},
        ).status_code
        == 201
    )
    assert owner.put(grant, json={"active": False, "version": 1}).status_code == 200
    assert (
        post(
            alice,
            "/internal-posts",
            {"kind": "bulletin", "title": "Revoked", "body": "No"},
        ).status_code
        == 403
    )
    with SessionLocal.begin() as db:
        db.get(m.User, fixture["users"][3]).role = "admin"
    assert fixture["clients"]["eve"].get("/api/v1/internal-posts").status_code == 403


def test_receipts_paginate_current_roster(fixture):
    owner = fixture["clients"]["manager"]
    row = create(owner)
    assert (
        post(owner, f"/internal-posts/{row['id']}/publish", decision(1)).status_code
        == 200
    )
    with SessionLocal.begin() as db:
        hashed = db.get(m.User, fixture["users"][1]).password_hash
        for i in range(31):
            user = m.User(
                branch_id=fixture["branch"],
                name=f"Roster {i}",
                login=f"roster-{i}",
                password_hash=hashed,
                role="employee",
            )
            db.add(user)
            db.flush()
            db.add(
                m.Employee(
                    branch_id=fixture["branch"],
                    user_id=user.id,
                    name=user.name,
                    code=f"R{i}",
                )
            )
    first = owner.get(f"/api/v1/internal-posts/{row['id']}/receipts").json()
    second = owner.get(f"/api/v1/internal-posts/{row['id']}/receipts?page=2").json()
    assert first["total"] == second["total"] == 34
    assert len(first["items"]) == 30 and len(second["items"]) == 4
    assert not {x["employee_id"] for x in first["items"]} & {
        x["employee_id"] for x in second["items"]
    }


@pytest.mark.parametrize("kind", ["bulletin", "announcement", "message", "policy"])
def test_communication_categories_and_pagination(fixture, kind):
    owner = fixture["clients"]["manager"]
    alice = fixture["clients"]["alice"]
    row = create(owner, kind)
    assert (
        owner.get(f"/api/v1/internal-posts?kind={kind}&page_size=1").json()["items"][0][
            "id"
        ]
        == row["id"]
    )
    assert (
        owner.get(f"/api/v1/internal-posts?kind={kind}&page_size=1&page=2").json()[
            "items"
        ]
        == []
    )
    assert alice.get(f"/api/v1/internal-posts?kind={kind}").json()["total"] == 0
    url = f"/internal-posts/{row['id']}"
    assert post(owner, url + "/publish", decision(1)).status_code == 200
    assert post(alice, url + "/read", {"revision": 1}).status_code == 200
    listing = owner.get(f"/api/v1/internal-posts?kind={kind}").json()
    assert listing["items"][0]["read_count"] == 1
    assert owner.get("/api/v1/internal-posts?page_size=101").status_code == 422


def test_branch_greeting_version_race_and_acl(fixture):
    owner, alice = fixture["clients"]["manager"], fixture["clients"]["alice"]
    path = "/api/v1/internal-posts/greeting"
    initial = owner.get(path).json()
    assert initial == {"message": "Chúc bạn một ngày làm việc hiệu quả", "version": 0}
    assert (
        alice.put(path, json={"message": "Forbidden", "version": 0}).status_code == 403
    )
    payload = {"message": "Chúc bạn một ca làm vui vẻ", "version": 0}
    with ThreadPoolExecutor(max_workers=2) as pool:
        statuses = sorted(
            pool.map(lambda _: owner.put(path, json=payload).status_code, (0, 1))
        )
    assert statuses == [200, 409]
    assert alice.get(path).json() == {"message": payload["message"], "version": 1}
    assert owner.put(path, json={"message": "x" * 81, "version": 1}).status_code == 422
    assert owner.put(path, json={"message": "", "version": 1}).status_code == 422
    assert owner.put(path, json={"message": "   ", "version": 1}).status_code == 422
    with SessionLocal.begin() as db:
        other = m.Branch(name="Other greeting branch")
        db.add(other)
        db.flush()
        db.add(
            m.BranchGreeting(
                branch_id=other.id, message="Private other branch greeting", version=9
            )
        )
    assert alice.get(path).json()["message"] == payload["message"]
    assert (
        owner.put(path, json={"message": initial["message"], "version": 1}).status_code
        == 200
    )
    assert alice.get(path).json() == {"message": initial["message"], "version": 2}
