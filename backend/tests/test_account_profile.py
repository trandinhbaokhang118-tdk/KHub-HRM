from backend.app import models as m
from backend.app.db import SessionLocal
from sqlalchemy import select, func


def test_owner_profile_isolated_validated_versioned(fixture):
    owner = fixture["clients"]["manager"]
    alice = fixture["clients"]["alice"]
    assert alice.get("/api/v1/account/profile").status_code == 403
    assert (
        alice.put(
            "/api/v1/account/profile/additional",
            json={"version": 0, "values": {"religion": "Private"}},
        ).status_code
        == 403
    )
    assert owner.get("/api/v1/account/profile").json() == {
        "personal": {},
        "version": 0,
        "identity_front_saved": False,
        "identity_back_saved": False,
    }
    values = {
        "last_name": "Test",
        "first_name": "Owner",
        "email": "owner@example.test",
        "phone": "0900000000",
        "birth_date": "1990-01-01",
        "gender": "Nam",
        "province": "Test",
        "ward": "Test",
        "address": "Test",
        "current_province": "Test",
        "current_ward": "Test",
        "current_address": "Test",
    }
    assert (
        owner.put(
            "/api/v1/account/profile/basic",
            json={"version": 0, "values": {**values, "phone": "bad"}},
        ).status_code
        == 422
    )
    response = owner.put(
        "/api/v1/account/profile/basic", json={"version": 0, "values": values}
    )
    assert response.status_code == 200, response.text
    assert response.json()["version"] == 1
    assert (
        owner.put(
            "/api/v1/account/profile/additional",
            json={"version": 0, "values": {"religion": "stale"}},
        ).status_code
        == 409
    )
    assert (
        owner.put(
            "/api/v1/account/profile/work",
            json={"version": 1, "values": {"role": "admin"}},
        ).status_code
        == 422
    )
    assert (
        owner.put(
            "/api/v1/account/profile/additional",
            json={"version": 1, "values": {"religion": "Updated"}},
        ).status_code
        == 200
    )
    assert (
        owner.get("/api/v1/account/profile").json()["personal"]["email"]
        == values["email"]
    )
    history = owner.get("/api/v1/account/profile-history").json()
    assert history["total"] == 2
    assert history["items"][0]["section"] == "additional"
    assert "values" not in history["items"][0]
    with SessionLocal.begin() as db:
        # An unrelated account's record can never be selected through this API.
        db.add(
            m.AccountProfile(
                user_id=fixture["users"][1],
                data={"email": "other@example.test"},
                version=1,
            )
        )
    assert (
        owner.get("/api/v1/account/profile").json()["personal"]["email"]
        == values["email"]
    )
    assert alice.get("/api/v1/account/profile-history").status_code == 403
    with SessionLocal() as db:
        assert (
            db.scalar(
                select(func.count())
                .select_from(m.Employee)
                .where(m.Employee.user_id == fixture["users"][0])
            )
            == 0
        )
