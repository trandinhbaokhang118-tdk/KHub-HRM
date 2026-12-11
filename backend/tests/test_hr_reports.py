from datetime import datetime, timedelta
from zoneinfo import ZoneInfo
from sqlalchemy import select

from backend.app import models as m
from backend.app.db import SessionLocal
from conftest import assign_all, post
from test_payroll import approved_work, add_rate, generate


KINDS = [
    "personnel",
    "hourly",
    "attendance",
    "devices",
    "punctuality",
    "salary",
    "fund",
    "raises",
    "tasks",
    "staffing",
]


def test_punctuality_unique_match_and_ambiguous_fragments(fixture, monkeypatch):
    f = fixture
    assign_all(f)
    monkeypatch.setattr(
        m, "now", lambda: datetime.fromisoformat("2031-01-01T00:00:00+00:00")
    )
    with SessionLocal() as db:
        shift = db.get(m.Shift, f["shifts"][0])
        start, end = shift.start_at, shift.end_at
    approved_work(
        f,
        (start + timedelta(minutes=5)).isoformat(),
        (end - timedelta(minutes=10)).isoformat(),
    )
    data = read(f, "punctuality", "2030-01")
    assert len(data["items"]) == 1
    assert data["items"][0]["late"] == 300
    assert data["items"][0]["early"] == 600
    assert data["totals"]["Chưa ghép duy nhất"] == 1
    # A second non-overlapping fragment in the same shift makes attribution ambiguous.
    approved_work(f, start.isoformat(), (start + timedelta(minutes=4)).isoformat())
    ambiguous = read(f, "punctuality", "2030-01")
    assert ambiguous["items"] == []
    assert ambiguous["totals"]["Chưa ghép duy nhất"] == 2


def read(f, kind, month="2025-01", actor="manager"):
    response = f["clients"][actor].get(f"/api/v1/hr-reports/{kind}?month={month}")
    assert response.status_code == 200, response.text
    return response.json()


def test_report_scope_missing_sources_and_published_staffing(fixture):
    f = fixture
    for kind in KINDS:
        assert (
            f["clients"]["alice"]
            .get(f"/api/v1/hr-reports/{kind}?month=2025-01")
            .status_code
            == 403
        )
    device = read(f, "devices")
    assert device["availability"] == "unavailable" and device["items"] == []
    assert "T20/T21" in device["source"]
    assert len(read(f, "personnel")["items"]) == len(f["employees"])
    with SessionLocal.begin() as db:
        p = db.get(m.Period, f["period"])
        month = p.start_at.astimezone(ZoneInfo("Asia/Ho_Chi_Minh")).strftime("%Y-%m")
    assert read(f, "hourly", month)["items"] == []
    assign_all(f)
    hourly = read(f, "hourly", month)
    assert hourly["totals"]["Giây phân công"] == 480 * 60
    staffing = read(f, "staffing", month)
    assert staffing["totals"]["Thiếu lượt"] == 0
    assert (
        staffing["totals"]["Nhu cầu lượt"]
        == staffing["totals"]["Đã phân công lượt"]
        == 2
    )
    assert all(row["revision"] == 1 for row in staffing["items"])
    with SessionLocal.begin() as db:
        user = db.scalar(select(m.User).where(m.User.login == "alice"))
        db.add(
            m.BranchManagement(
                branch_id=user.branch_id,
                user_id=user.id,
                granted_by=db.scalar(select(m.User.id).where(m.User.role == "owner")),
                active=True,
            )
        )
    assert (
        f["clients"]["alice"]
        .get("/api/v1/hr-reports/personnel?month=2025-01")
        .status_code
        == 200
    )
    for kind in ["salary", "fund", "raises"]:
        assert (
            f["clients"]["alice"]
            .get(f"/api/v1/hr-reports/{kind}?month=2025-01")
            .status_code
            == 403
        )
    assert (
        f["clients"]["manager"]
        .get("/api/v1/hr-reports/attendance?month=2025-13")
        .status_code
        == 422
    )


def test_demo_device_samples_do_not_replace_other_reports(fixture):
    assign_all(fixture)
    with SessionLocal.begin() as db:
        period = db.get(m.Period, fixture["period"])
        db.get(m.Branch, period.branch_id).demo = True
        month = period.start_at.astimezone(ZoneInfo("Asia/Ho_Chi_Minh")).strftime(
            "%Y-%m"
        )

    devices = read(fixture, "devices", month)
    assert devices["availability"] == "available"
    assert devices["items"]
    assert all(row["status"] == "Mô phỏng" for row in devices["items"])
    assert len(read(fixture, "personnel", month)["items"]) == len(fixture["employees"])
    assert read(fixture, "hourly", month)["totals"]["Giây phân công"] == 480 * 60


def test_report_approved_work_and_financial_reconciliation(fixture):
    f = fixture
    approved_work(f)
    assert read(f, "attendance")["totals"]["Giây công"] == 3600
    assert read(f, "attendance", "2025-02")["totals"]["Giây công"] == 7200
    add_rate(f)
    add_rate(f, day="2025-01-15", rate=35000)
    rates = read(f, "raises")["items"]
    assert rates[0]["change"] == "Khởi tạo"
    assert rates[1]["change"] == 5000
    slip = generate(f)
    assert read(f, "salary")["items"] == []
    response = post(
        f["clients"]["manager"],
        f"/payroll/{slip['id']}/approve",
        {"version": slip["version"]},
    )
    assert response.status_code == 200, response.text
    salary = read(f, "salary")
    assert salary["totals"]["Phải trả VND"] == 35000
    assert salary["items"][0]["base"] == 35000
    fund = read(f, "fund")
    assert fund["totals"] == {
        "Đã chốt VND": 35000,
        "Đã trả VND": 0,
        "Còn phải trả VND": 35000,
        "Chi phí BH doanh nghiệp VND": 0,
        "Chi phí công đoàn doanh nghiệp VND": 0,
    }
    owner = f["clients"]["manager"]
    response = post(
        owner,
        f"/payroll/{slip['id']}/payments",
        {
            "amount_vnd": 10000,
            "method": "cash",
            "reference": "REPORT-PAY",
            "reason": "Đã thanh toán thực tế được đối chiếu",
            "paid_at": "2025-02-03T00:00:00+07:00",
        },
        key="report-pay-001",
    )
    assert response.status_code == 201, response.text
    assert read(f, "fund")["totals"]["Còn phải trả VND"] == 25000


def test_report_tasks_and_cross_branch(fixture):
    f = fixture
    with SessionLocal.begin() as db:
        employee = db.get(m.Employee, f["employees"][0])
        owner_id = db.scalar(select(m.User.id).where(m.User.role == "owner"))
        db.add(
            m.StaffTask(
                branch_id=employee.branch_id,
                employee_id=employee.id,
                created_by=owner_id,
                title="Việc kiểm chứng",
                description="",
                due_at=datetime.fromisoformat("2025-02-01T00:00:00+07:00"),
                checklist=[],
                status="assigned",
            )
        )
        foreign = m.Branch(name="Ngoài scope")
        db.add(foreign)
        db.flush()
        foreign_id = foreign.id
        db.add(m.Employee(branch_id=foreign_id, code="FOREIGN", name="Không được lộ"))
    assert read(f, "tasks")["items"] == []
    tasks = read(f, "tasks", "2025-02")
    assert tasks["totals"]["Tổng việc"] == 1
    assert tasks["items"][0]["overdue"] == "Có"
    assert "Không được lộ" not in str(read(f, "personnel"))
    assert (
        f["clients"]["manager"]
        .get(
            "/api/v1/hr-reports/personnel?month=2025-01",
            headers={"X-Branch-ID": foreign_id},
        )
        .status_code
        == 403
    )
