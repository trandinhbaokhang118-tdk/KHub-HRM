import base64
from concurrent.futures import ThreadPoolExecutor
from datetime import timedelta
from io import BytesIO
import pytest
from PIL import Image
from sqlalchemy import select, text, func
from sqlalchemy.exc import DBAPIError
from backend.app import models as m
from backend.app.db import SessionLocal
from backend.app.private_files import purge_expired_once
from conftest import post
from test_action_permissions import task, departments, role, grant
from test_contracts import create_contract, decision


def image_body(version=1):
    output = BytesIO()
    Image.new("RGB", (4, 4), "blue").save(output, format="PNG")
    return {
        "name": "ảnh kiểm chứng.png",
        "object_version": version,
        "content_base64": base64.b64encode(output.getvalue()).decode(),
    }


def test_task_private_files_scope_reencode_retry_delete_and_terminal(fixture):
    f = fixture
    owner, alice, bob = [f["clients"][key] for key in ("manager", "alice", "bob")]
    row = task(f, f["employees"][0])
    path = f"/staff-tasks/{row['id']}/files"
    assert post(owner, path, image_body()).status_code == 403
    with ThreadPoolExecutor(max_workers=2) as pool:
        results = list(pool.map(lambda _: post(alice, path, image_body()), range(2)))
    assert [r.status_code for r in results] == [201, 201]
    file = results[0].json()
    assert file["id"] == results[1].json()["id"] and file["mime"] == "image/jpeg"
    url = f"/api/v1/private-files/{file['id']}"
    assert bob.get(url + "/content").status_code == 404
    assert bob.get("/api/v1" + path).status_code == 404
    downloaded = alice.get(url + "/content")
    assert (
        downloaded.status_code == 200
        and downloaded.headers["cache-control"] == "no-store"
    )
    assert base64.b64decode(downloaded.json()["content_base64"]).startswith(b"\xff\xd8")
    assert "content_base64" not in owner.get("/api/v1" + path).json()[0]
    assert (
        bob.request(
            "DELETE",
            url,
            json={"version": 1, "reason": "Không được xóa tệp người khác"},
        ).status_code
        == 404
    )
    erased = alice.request(
        "DELETE", url, json={"version": 1, "reason": "Gỡ ảnh minh chứng bị tải nhầm"}
    )
    assert erased.status_code == 200 and erased.json()["version"] == 2
    assert owner.get(url + "/content").status_code == 410
    with SessionLocal() as db:
        file_row = db.get(m.PrivateFile, file["id"])
        assert file_row.data is None
        assert db.scalar(select(func.count()).select_from(m.PrivateFile)) == 1
    with SessionLocal.begin() as db:
        db.get(m.StaffTask, row["id"]).status = "completed"
    assert post(alice, path, image_body()).status_code == 403


def test_department_file_access_follows_current_scope_and_expiry(fixture):
    f = fixture
    a, b = departments(f)
    row = task(f, f["employees"][1])
    path = f"/staff-tasks/{row['id']}/files"
    created = post(f["clients"]["bob"], path, image_body())
    assert created.status_code == 201
    file = created.json()
    r = role(f, ["tasks.read"])
    grant(f, r, a)
    alice = f["clients"]["alice"]
    url = f"/api/v1/private-files/{file['id']}/content"
    assert alice.get(url).status_code == 200
    with SessionLocal.begin() as db:
        db.get(m.Employee, f["employees"][1]).department_id = b
    assert alice.get(url).status_code == 404
    with SessionLocal.begin() as db:
        # Expiry is immutable: tests insert an already-expired independent record.
        original = db.get(m.PrivateFile, file["id"])
        expired = m.PrivateFile(
            branch_id=f["branch"],
            employee_id=f["employees"][1],
            task_id=row["id"],
            created_by=f["users"][2],
            name="old.jpg",
            mime="image/jpeg",
            size=1,
            sha256="0" * 64,
            data=b"x",
            expires_at=m.now() - timedelta(seconds=1),
        )
        db.add(expired)
        db.flush()
        expired_id = expired.id
        assert original.data
    assert (
        f["clients"]["bob"]
        .get(f"/api/v1/private-files/{expired_id}/content")
        .status_code
        == 410
    )
    assert purge_expired_once() is True and purge_expired_once() is False
    with SessionLocal() as db:
        assert db.get(m.PrivateFile, expired_id).data is None


def test_contract_revision_attachments_publish_privacy_immutability(fixture):
    f = fixture
    owner, alice, bob = [f["clients"][key] for key in ("manager", "alice", "bob")]
    contract, _ = create_contract(f)
    cid = contract["id"]
    path = f"/contracts/{cid}/versions/1/files"
    created = post(owner, path, image_body())
    assert created.status_code == 201, created.text
    file = created.json()
    url = f"/api/v1/private-files/{file['id']}"
    assert alice.get(url + "/content").status_code == 404
    assert post(owner, f"/contracts/{cid}/publish", decision(1)).status_code == 200
    assert alice.get(url + "/content").status_code == 200
    assert bob.get(url + "/content").status_code == 404
    assert post(owner, path, image_body(2)).status_code == 409
    assert (
        owner.request(
            "DELETE",
            url,
            json={"version": 1, "reason": "Không thay bằng chứng đã phát hành"},
        ).status_code
        == 409
    )
    with SessionLocal() as db:
        with pytest.raises(DBAPIError):
            db.execute(
                text("UPDATE private_files SET data=:payload WHERE id=:id"),
                {"payload": b"changed", "id": file["id"]},
            )
            db.commit()
        db.rollback()


def test_invalid_file_bytes_name_and_object_version(fixture):
    f = fixture
    row = task(f, f["employees"][0])
    alice = f["clients"]["alice"]
    path = f"/staff-tasks/{row['id']}/files"
    assert (
        post(
            alice,
            path,
            {
                **image_body(),
                "content_base64": base64.b64encode(b"<svg onload=alert(1)>").decode(),
            },
        ).status_code
        == 422
    )
    assert (
        post(alice, path, {**image_body(), "name": "../escape.png"}).status_code == 422
    )
    assert post(alice, path, image_body(99)).status_code == 409
    assert (
        post(alice, path, {**image_body(), "content_base64": "%%%%"}).status_code == 422
    )
    with SessionLocal() as db:
        assert db.scalar(select(func.count()).select_from(m.PrivateFile)) == 0
