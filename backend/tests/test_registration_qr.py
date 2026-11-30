import base64
from conftest import post


def test_registration_qr_does_not_grant_access_and_respects_deadline(fixture):
    owner = fixture["clients"]["manager"]
    employee = fixture["clients"]["alice"]
    pid = fixture["period"]
    response = owner.get(f"/api/v1/periods/{pid}/registration-qr")
    assert response.status_code == 200, response.text
    data = response.json()
    assert (
        data["url"]
        == f"http://localhost:5173/availability#branch={fixture['branch']}&period={pid}"
    )
    assert b"<svg" in base64.b64decode(data["image"].split(",", 1)[1])
    assert employee.get(f"/api/v1/periods/{pid}/registration-qr").status_code == 403
    revision = owner.get("/api/v1/me").json()["branch"]["revision"]
    deadline = owner.get("/api/v1/periods").json()[0]["deadline"]
    assert (
        owner.patch(
            f"/api/v1/periods/{pid}",
            json={
                "revision": revision,
                "deadline": deadline,
                "registration_open": False,
            },
        ).status_code
        == 200
    )
    assert owner.get(f"/api/v1/periods/{pid}/registration-qr").status_code == 409
    assert (
        post(employee, f"/shifts/{fixture['shifts'][0]}/registrations/me").status_code
        == 409
    )
