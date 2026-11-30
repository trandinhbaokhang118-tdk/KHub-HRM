from conftest import post


def test_correction_month_intersection_before_count_and_status(fixture):
    owner, alice, bob = [
        fixture["clients"][name] for name in ("manager", "alice", "bob")
    ]
    overnight = post(
        alice,
        "/attendance/corrections",
        {
            "start_at": "2025-01-31T23:00:00+07:00",
            "end_at": "2025-02-01T02:00:00+07:00",
            "reason": "Đề nghị đối chiếu ca qua tháng",
        },
    )
    assert overnight.status_code == 201, overnight.text
    boundary = post(
        alice,
        "/attendance/corrections",
        {
            "start_at": "2025-02-01T02:00:00+07:00",
            "end_at": "2025-02-01T03:00:00+07:00",
            "reason": "Công liền biên không thuộc tháng trước",
        },
    )
    assert boundary.status_code == 201, boundary.text
    assert (
        owner.get("/api/v1/attendance/corrections?month=2025-01").json()["total"] == 1
    )
    assert (
        owner.get("/api/v1/attendance/corrections?month=2025-02").json()["total"] == 2
    )
    assert (
        owner.get("/api/v1/attendance/corrections?month=2025-03").json()["total"] == 0
    )
    assert owner.get("/api/v1/attendance/corrections?month=2025-13").status_code == 422
    assert owner.get("/api/v1/attendance/corrections?month=2025-2").status_code == 422
    assert bob.get("/api/v1/attendance/corrections?month=2025-01").json()["total"] == 0
    assert (
        owner.get(
            "/api/v1/attendance/corrections?month=2025-01&status=approved"
        ).json()["total"]
        == 0
    )
    approved = post(
        owner,
        f"/attendance/corrections/{overnight.json()['id']}/approve",
        {"version": 1, "reason": "Đã kiểm tra bằng chứng làm việc"},
    )
    assert approved.status_code == 200, approved.text
    assert (
        owner.get(
            "/api/v1/attendance/corrections?month=2025-01&status=approved"
        ).json()["total"]
        == 1
    )
    assert owner.get("/api/v1/attendance/work?month=2025-01").json()["seconds"] == 3600
    assert owner.get("/api/v1/attendance/work?month=2025-02").json()["seconds"] == 7200
