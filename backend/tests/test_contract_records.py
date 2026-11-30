from datetime import datetime
import base64
from sqlalchemy import select, func
from backend.app import models as m
from backend.app.db import SessionLocal
from backend.app.employee_xlsx import workbook_bytes
from backend.app.contract_records import HEADERS
from conftest import post
from test_contracts import decision


def setup(info, kind="main"):
    owner = info["clients"]["manager"]
    template = post(
        owner,
        "/contract-templates",
        {
            "kind": kind,
            "title": "Mẫu kiểm thử",
            "body": "Nội dung được chủ cơ sở chuẩn bị.",
        },
    ).json()
    with SessionLocal() as db:
        emp = db.get(m.Employee, info["employees"][0])
        code, name = emp.code, emp.name
    record = {
        "employee_id": info["employees"][0],
        "contract_type": "fixed",
        "template_revision_id": template["revision_id"],
        "term_months": 12,
        "start_day": "2030-01-31",
        "signed_on": "2030-01-29",
        "kind": kind,
    }
    rows = [
        [
            code,
            name,
            "",
            "Mẫu kiểm thử",
            "TEST-001",
            "12",
            "31/01/2030",
            "29/01/2030",
            "Chưa ký",
        ]
    ]
    return owner, record, rows


def upload(rows):
    return {
        "file_base64": base64.b64encode(
            workbook_bytes(
                HEADERS,
                rows,
                [
                    ("Danh sách import hợp đồng", HEADERS, rows),
                    (
                        "Mẫu hợp đồng",
                        ["Tên mẫu", "Loại hợp đồng"],
                        [["Mẫu kiểm thử", "HĐLĐ xác định thời hạn (≤ 36 tháng)"]],
                    ),
                ],
            )
        ).decode()
    }


def test_directory_missing_and_date_code_scope(fixture):
    owner, data, rows = setup(fixture)
    before = owner.get("/api/v1/contract-records").json()
    assert before["summary"]["missing"] == 3
    saved = post(owner, "/contract-records", data)
    assert saved.status_code == 201, saved.text
    row = saved.json()
    assert row["code"].startswith("HD")
    assert datetime.fromisoformat(row["end_at"]) == datetime.fromisoformat(
        "2031-01-30T17:00:00+00:00"
    )
    assert row["details"]["signed_on"] == "2030-01-29"
    listing = owner.get("/api/v1/contract-records?status=draft&page_size=1").json()
    assert listing["total"] == 1 and listing["summary"]["missing"] == 2
    assert owner.get("/api/v1/contract-records?status=effective").json()["total"] == 0
    assert (
        post(owner, "/contract-records", {**data, "code": row["code"]}).status_code
        == 409
    )
    assert (
        post(owner, "/contract-records", {**data, "term_months": 37}).status_code == 422
    )
    assert (
        post(
            owner, "/contract-records", {**data, "contract_type": "indefinite"}
        ).status_code
        == 422
    )
    for endpoint in (
        "/contract-records",
        "/contract-records/export",
        "/contract-records/import-template",
    ):
        assert fixture["clients"]["alice"].get("/api/v1" + endpoint).status_code == 403
    assert (
        post(fixture["clients"]["alice"], "/contract-records", data).status_code == 403
    )
    with SessionLocal.begin() as db:
        branch = m.Branch(name="Other contract branch")
        db.add(branch)
        db.flush()
        emp = m.Employee(branch_id=branch.id, code="OTHER", name="Other")
        db.add(emp)
        db.flush()
        eid = emp.id
    assert (
        post(owner, "/contract-records", {**data, "employee_id": eid}).status_code
        == 404
    )


def test_import_atomic_replay_and_private_exact_template(fixture):
    owner, data, rows = setup(fixture)
    body = upload(rows)
    raw = base64.b64decode(body["file_base64"])
    assert (
        owner.put("/api/v1/contract-records/import-template", json=body).status_code
        == 200
    )
    assert (
        base64.b64decode(
            owner.get("/api/v1/contract-records/import-template").json()["file_base64"]
        )
        == raw
    )
    preview = post(owner, "/contract-records/import-preview", body)
    assert preview.status_code == 200, preview.text
    assert preview.json()["valid"], preview.text
    with SessionLocal() as db:
        assert db.scalar(select(func.count()).select_from(m.EmploymentContract)) == 0
    commit = {**body, "preview_digest": preview.json()["preview_digest"]}
    saved = post(owner, "/contract-records/import", commit)
    assert saved.status_code == 200 and saved.json()["created"] == 1, saved.text
    assert post(owner, "/contract-records/import", commit).status_code == 409
    bad = [list(rows[0]), list(rows[0])]
    bad[0][4] = "SECOND"
    bad[1][0] = "FOREIGN"
    bad[1][4] = "THIRD"
    invalid = upload(bad)
    reviewed = post(owner, "/contract-records/import-preview", invalid).json()
    assert not reviewed["valid"]
    assert (
        post(
            owner,
            "/contract-records/import",
            {**invalid, "preview_digest": reviewed["preview_digest"]},
        ).status_code
        == 422
    )
    with SessionLocal() as db:
        assert db.scalar(select(func.count()).select_from(m.EmploymentContract)) == 1
    exported = owner.get("/api/v1/contract-records/export")
    assert exported.status_code == 200
    assert base64.b64decode(exported.json()["file_base64"]).startswith(b"PK")


def test_addendum_requires_published_containing_parent(fixture):
    owner, data, rows = setup(fixture)
    parent = post(owner, "/contract-records", data).json()
    _, addon, _ = setup(fixture, "addendum")
    addon["parent_id"] = parent["id"]
    assert post(owner, "/contract-records", addon).status_code == 422
    assert (
        post(owner, f"/contracts/{parent['id']}/publish", decision(1)).status_code
        == 200
    )
    assert post(owner, "/contract-records", addon).status_code == 201
    assert (
        post(
            owner, "/contract-records", {**addon, "start_day": "2029-01-01"}
        ).status_code
        == 422
    )
