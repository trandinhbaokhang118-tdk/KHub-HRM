from sqlalchemy import select
from conftest import post
from backend.app import models as m
from backend.app.db import SessionLocal
from backend.app.payroll import calculate_base
from test_payroll import add_rate


def test_overtime_review_percentage_overnight_and_immutable(fixture):
    owner = fixture["clients"]["manager"]
    alice = fixture["clients"]["alice"]
    add_rate(fixture)
    proposal = post(
        alice,
        "/attendance/corrections",
        {
            "start_at": "2025-01-31T23:00:00+07:00",
            "end_at": "2025-02-01T01:00:00+07:00",
            "reason": "Đề nghị công tăng ca qua đêm",
        },
    ).json()
    path = f"/attendance/corrections/{proposal['id']}/approve"
    base = {
        "version": proposal["version"],
        "reason": "Đã đối chiếu công tăng ca độc lập",
    }
    assert (
        post(
            owner,
            path,
            {
                **base,
                "overtime": {"pay_type": "percentage", "percent": 0, "taxable": True},
            },
        ).status_code
        == 422
    )
    assert (
        post(
            owner,
            path,
            {
                **base,
                "overtime": {
                    "pay_type": "percentage",
                    "percent": 1001,
                    "taxable": True,
                },
            },
        ).status_code
        == 422
    )
    assert (
        post(
            alice, path, {**base, "overtime": {"percent": 150, "taxable": True}}
        ).status_code
        == 403
    )
    result = post(
        owner,
        path,
        {
            **base,
            "overtime": {"pay_type": "percentage", "percent": 150, "taxable": False},
        },
    )
    assert result.status_code == 200, result.text
    assert result.json()["overtime"] == {
        "pay_type": "percentage",
        "percent": 150,
        "taxable": False,
    }
    assert (
        post(
            owner, path, {**base, "overtime": {"percent": 200, "taxable": True}}
        ).status_code
        == 409
    )
    with SessionLocal() as db:
        for month in ["2025-01", "2025-02"]:
            payroll = calculate_base(db, fixture["employees"][0], month)
            assert payroll["total_vnd"] == 45000
            segment = payroll["days"][0]["overtime_segments"][0]
            assert segment["seconds"] == 3600 and segment["taxable"] is False
            assert (
                payroll["overtime_tax_classification"]
                == "explicit_review_metadata_only_not_tax_withholding"
            )
        work = db.scalar(
            select(m.ApprovedWork).where(m.ApprovedWork.correction_id == proposal["id"])
        )
        assert work.overtime["percent"] == 150
