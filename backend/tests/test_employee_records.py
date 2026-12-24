import base64
from concurrent.futures import ThreadPoolExecutor
from sqlalchemy import func, select
from backend.app import models as m
from backend.app.db import SessionLocal
from backend.app.employee_xlsx import HEADERS, PROBATION, read_tables, workbook_bytes
from conftest import post


def references(info):
    with SessionLocal.begin() as db:
        branch = db.get(m.Branch, info["branch"])
        department = m.Department(
            organization_id=branch.organization_id, name="Bộ phận Nhân viên"
        )
        position = m.CatalogEntry(
            branch_id=branch.id, kind="position", name="Nhân viên"
        )
        db.add_all([department, position])
        db.flush()
        return department.id, position.id


def sheet_rows():
    return [
        [
            "Test Coffee",
            "NV100",
            "Nguyễn",
            "Nhân viên A",
            "a@example.test",
            "Nam",
            "0900000001",
            "01/12/2030",
            "Nhân viên",
            "Bộ phận Nhân viên",
            "",
            "PARTTIME",
            "25000",
            "0",
            "Theo chi nhánh chấm công",
            "01/01/2000",
        ],
        [
            "Test Coffee",
            "NV101",
            "Nguyễn",
            "Nhân viên B",
            "b@example.test",
            "Nữ",
            "0900000002",
            "01/12/2030",
            "Nhân viên",
            "Bộ phận Nhân viên",
            "",
            "FULLTIME",
            "6000000",
            "100000",
            "Theo chi nhánh chấm công",
            "01/01/2000",
        ],
    ]


def upload(rows, mode="create"):
    return {
        "file_base64": base64.b64encode(workbook_bytes(HEADERS, rows)).decode(),
        "mode": mode,
    }


def test_employee_excel_atomic_rates_upsert_and_scope(paid_employee_capacity):
    fixture = paid_employee_capacity
    department, position = references(fixture)
    owner = fixture["clients"]["manager"]
    body = upload(sheet_rows())
    preview = post(owner, "/employee-records/import-preview", body)
    assert preview.status_code == 200, preview.text
    data = preview.json()
    assert data["valid"] and data["total"] == 2
    assert data["rows"][0]["data"]["personal"]["phone"] == "0900000001"
    with SessionLocal() as db:
        assert db.scalar(select(func.count()).select_from(m.Employee)) == 3
    saved = post(
        owner,
        "/employee-records/import",
        {**body, "preview_digest": data["preview_digest"]},
    )
    assert saved.status_code == 200, saved.text
    assert saved.json() == {"created": 2, "updated": 0}
    with SessionLocal() as db:
        employees = db.scalars(
            select(m.Employee)
            .where(m.Employee.code.in_(["NV100", "NV101"]))
            .order_by(m.Employee.code)
        ).all()
        rates = [
            db.scalar(select(m.WageRate).where(m.WageRate.employee_id == e.id))
            for e in employees
        ]
        assert rates[0].hourly_vnd == 25000 and rates[0].monthly_vnd is None
        assert rates[1].monthly_vnd == 6000000 and rates[1].hourly_vnd is None
        assert all(
            e.department_id == department and e.position_id == position
            for e in employees
        )
        eid = employees[0].id
    assert (
        post(
            owner,
            "/employee-records/import",
            {**body, "preview_digest": data["preview_digest"]},
        ).status_code
        == 409
    )
    duplicate = post(owner, "/employee-records/import-preview", body).json()
    assert not duplicate["valid"]
    revised = sheet_rows()
    revised[0][6] = "0900000099"
    update_body = upload(revised, "upsert")
    review = post(owner, "/employee-records/import-preview", update_body).json()
    assert review["valid"] and all(x["action"] == "update" for x in review["rows"])
    updated = post(
        owner,
        "/employee-records/import",
        {**update_body, "preview_digest": review["preview_digest"]},
    )
    assert updated.status_code == 200, updated.text
    assert updated.json() == {"created": 0, "updated": 2}
    details = owner.get(f"/api/v1/employee-records/{eid}").json()
    assert details["personal"]["phone"] == "0900000099"
    assert (
        fixture["clients"]["alice"].get(f"/api/v1/employee-records/{eid}").status_code
        == 403
    )
    assert (
        post(
            fixture["clients"]["alice"], "/employee-records/import-preview", body
        ).status_code
        == 403
    )
    public_row = next(
        x for x in owner.get("/api/v1/employees").json()["items"] if x["id"] == eid
    )
    assert public_row["phone"] == "0900000099" and "personal" not in public_row
    exported = owner.get("/api/v1/employee-records/export")
    assert exported.status_code == 200
    _, tables = read_tables(exported.json()["file_base64"])
    assert len(tables[0]["rows"]) == 5
    for linked, count in (("true", 3), ("false", 2)):
        subset = owner.get(f"/api/v1/employee-records/export?has_account={linked}")
        _, sheets = read_tables(subset.json()["file_base64"])
        assert len(sheets[0]["rows"]) == count
    revised[0][12] = "30000"
    conflict = post(
        owner, "/employee-records/import-preview", upload(revised, "upsert")
    )
    assert not conflict.json()["valid"]


def test_invalid_file_no_partial_and_foreign_branch(paid_employee_capacity):
    fixture = paid_employee_capacity
    references(fixture)
    owner = fixture["clients"]["manager"]
    rows = sheet_rows()
    rows[1][4] = "invalid"
    body = upload(rows)
    review = post(owner, "/employee-records/import-preview", body).json()
    assert not review["valid"] and review["rows"][1]["errors"]
    assert (
        post(
            owner,
            "/employee-records/import",
            {**body, "preview_digest": review["preview_digest"]},
        ).status_code
        == 422
    )
    with SessionLocal() as db:
        assert db.scalar(select(func.count()).select_from(m.Employee)) == 3
        assert db.scalar(select(func.count()).select_from(m.WageRate)) == 0
    rows = sheet_rows()
    rows[0][0] = "Foreign branch"
    assert not post(owner, "/employee-records/import-preview", upload(rows)).json()[
        "valid"
    ]
    assert (
        post(
            owner, "/employee-records/import-preview", {"file_base64": "not-base64"}
        ).status_code
        == 422
    )


def test_concurrent_import_and_manual_auto_code(paid_employee_capacity):
    fixture = paid_employee_capacity
    references(fixture)
    owner = fixture["clients"]["manager"]
    body = upload(sheet_rows()[:1])
    review = post(owner, "/employee-records/import-preview", body).json()
    commit = {**body, "preview_digest": review["preview_digest"]}
    with ThreadPoolExecutor(max_workers=2) as pool:
        results = list(
            pool.map(
                lambda _: post(owner, "/employee-records/import", commit).status_code,
                range(2),
            )
        )
    assert sorted(results) == [200, 409]
    payload = dict(review["rows"][0]["data"])
    payload["code"] = ""
    payload["personal"]["official_salary"] = 0
    created = post(owner, "/employee-records", payload)
    assert created.status_code == 201, created.text
    assert created.json()["code"].startswith("NV")
    with SessionLocal() as db:
        assert (
            db.scalar(
                select(func.count())
                .select_from(m.Employee)
                .where(m.Employee.code == "NV100")
            )
            == 1
        )


def test_workbook_formula_rejected(paid_employee_capacity):
    fixture = paid_employee_capacity
    from io import BytesIO
    from zipfile import ZipFile

    owner = fixture["clients"]["manager"]
    raw = workbook_bytes(HEADERS, sheet_rows()[:1])
    out = BytesIO()
    with ZipFile(BytesIO(raw)) as source, ZipFile(out, "w") as target:
        for name in source.namelist():
            content = source.read(name)
            if name.endswith("sheet1.xml"):
                content = content.replace(b'<c r="A2"', b'<c r="A2"', 1).replace(
                    b'<row r="2">',
                    b'<row r="2"><c r="Z2"><f>HYPERLINK("http://example.test")</f><v>0</v></c>',
                )
            target.writestr(name, content)
    response = post(
        owner,
        "/employee-records/import-preview",
        {"file_base64": base64.b64encode(out.getvalue()).decode()},
    )
    assert response.status_code == 422


def test_manual_invitation_and_excel_invites_atomic(paid_employee_capacity):
    fixture = paid_employee_capacity
    from backend.app.api import hash_token

    references(fixture)
    owner = fixture["clients"]["manager"]
    review = post(
        owner, "/employee-records/import-preview", upload(sheet_rows()[:1])
    ).json()
    payload = review["rows"][0]["data"]
    payload["personal"]["gender"] = "Chưa cung cấp"
    response = post(owner, "/employee-records/invitation", payload)
    assert response.status_code == 201, response.text
    token = response.json()["invitation"]
    employee_id = response.json()["employee"]["id"]
    with SessionLocal() as db:
        employee = db.get(m.Employee, employee_id)
        assert employee.user_id is None
        invitation = db.scalar(
            select(m.AccountInvitation).where(
                m.AccountInvitation.employee_id == employee_id
            )
        )
        assert invitation.token_hash == hash_token(token)
        assert token not in invitation.token_hash
    assert (
        post(
            fixture["clients"]["alice"], "/employee-records/invitation", payload
        ).status_code
        == 403
    )
    body = {**upload(sheet_rows(), "upsert"), "create_invitations": True}
    preview = post(owner, "/employee-records/import-preview", body).json()
    assert preview["valid"]
    result = post(
        owner,
        "/employee-records/import",
        {**body, "preview_digest": preview["preview_digest"]},
    )
    assert result.status_code == 200, result.text
    assert len(result.json()["invitations"]) == 2
    with SessionLocal() as db:
        old = db.scalar(
            select(m.AccountInvitation).where(
                m.AccountInvitation.token_hash == hash_token(token)
            )
        )
        assert old.revoked
        assert (
            db.scalar(
                select(func.count())
                .select_from(m.AccountInvitation)
                .where(m.AccountInvitation.revoked.is_(False))
            )
            == 2
        )
    assert (
        post(
            owner,
            "/employee-records/import",
            {**body, "preview_digest": preview["preview_digest"]},
        ).status_code
        == 409
    )


def test_probation_sheet_and_closed_payroll_rate_guard(paid_employee_capacity):
    fixture = paid_employee_capacity
    references(fixture)
    owner = fixture["clients"]["manager"]
    rows = sheet_rows()[:1]
    rows[0][12] = "0"
    trial = rows[0] + [
        "Thử việc theo khoảng thời gian",
        "31/12/2030",
        "Mức lương thử việc",
        "0",
        "Không",
    ]
    raw = workbook_bytes(
        HEADERS,
        [],
        [
            ("Danh sách nhân viên chính thức", HEADERS, []),
            ("Danh sách nhân viên thử việc", HEADERS + PROBATION, [trial]),
        ],
    )
    body = {
        "file_base64": base64.b64encode(raw).decode(),
        "sheet": "Danh sách nhân viên thử việc",
    }
    review = post(owner, "/employee-records/import-preview", body)
    assert review.status_code == 200, review.text
    assert review.json()["valid"]
    assert review.json()["rows"][0]["data"]["employment_status"] == "probation"
    assert (
        post(
            owner,
            "/employee-records/import",
            {**body, "preview_digest": review.json()["preview_digest"]},
        ).status_code
        == 200
    )
    with SessionLocal.begin() as db:
        employee = db.scalar(select(m.Employee).where(m.Employee.code == "NV100"))
        db.add(
            m.Payroll(
                branch_id=fixture["branch"],
                employee_id=employee.id,
                month="2030-12",
                status="approved",
                snapshot={},
                total_vnd=0,
                created_by=fixture["users"][0],
                approved_by=fixture["users"][0],
            )
        )
        employee.profile_data = {
            **employee.profile_data,
            "bank": "Test bank",
            "bank_account": "00001111",
        }
    rows[0][12] = "25000"
    denied = post(owner, "/employee-records/import-preview", upload(rows, "upsert"))
    assert not denied.json()["valid"]
    assert any("chốt" in error for error in denied.json()["rows"][0]["errors"])
    rows[0][12] = "0"
    update = post(owner, "/employee-records/import-preview", upload(rows, "upsert"))
    assert update.json()["valid"]
    assert update.json()["rows"][0]["data"]["personal"]["bank_account"] == "00001111"


def test_full_record_identity_policy(paid_employee_capacity):
    info = paid_employee_capacity
    references(info)
    owner = info["clients"]["manager"]
    data = upload(sheet_rows()[:1])
    payload = post(owner, "/employee-records/import-preview", data).json()["rows"][0][
        "data"
    ]
    payload["personal"]["gender"] = "Nữ"
    url = "/api/v1/owner-settings/employees"
    assert (
        owner.put(
            url, json={"version": 0, "values": {"require_identity": True}}
        ).status_code
        == 200
    )
    assert (
        owner.post("/api/v1/employee-records/invitation", json=payload).status_code
        == 422
    )
    assert post(owner, "/employee-records/import-preview", data).json()["rows"][0][
        "errors"
    ]
    payload["personal"]["identity_number"] = "000000000000"
    assert (
        owner.post("/api/v1/employee-records/invitation", json=payload).status_code
        == 201
    )
    assert (
        owner.put(
            url, json={"version": 1, "values": {"require_identity": False}}
        ).status_code
        == 200
    )


def test_excel_rate_reprices_existing_hours_once(paid_employee_capacity):
    from test_payroll import approved_work

    f = paid_employee_capacity
    references(f)
    owner = f["clients"]["manager"]
    approved_work(f)

    def january():
        (row,) = owner.get("/api/v1/payroll?month=2025-01").json()["items"]
        return row

    old = january()
    assert old["snapshot"]["work_sync_error"]
    row = sheet_rows()[0]
    with SessionLocal() as db:
        emp = db.get(m.Employee, f["employees"][0])
        row[1] = emp.code
    row[7] = "01/01/2025"
    body = upload([row], "upsert")
    preview = post(owner, "/employee-records/import-preview", body).json()
    assert preview["valid"], preview["rows"][0]["errors"]
    assert january() == old
    result = post(
        owner,
        "/employee-records/import",
        {**body, "preview_digest": preview["preview_digest"]},
    )
    assert result.status_code == 200, result.text
    new = january()
    assert new["id"] == old["id"] and new["total_vnd"] == 25000
    assert new["version"] == old["version"] + 1
