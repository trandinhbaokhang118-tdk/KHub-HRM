from conftest import post


def test_shift_edit_stale_scope_and_history(fixture):
    c = fixture["clients"]["manager"]
    shifts = c.get("/api/v1/periods/" + fixture["period"] + "/shifts").json()
    shift = shifts[0]
    body = {k: shift[k] for k in ["label", "start_at", "end_at", "version"]}
    body["label"] = "Ca sửa"
    body["requirements"] = [
        {k: r[k] for k in ["label", "headcount", "skills"]}
        for r in shift["requirements"]
    ]
    r = c.patch("/api/v1/shifts/" + shift["id"], json=body)
    assert r.status_code == 200 and r.json()["version"] == 2
    assert c.patch("/api/v1/shifts/" + shift["id"], json=body).status_code == 409
    assert (
        fixture["clients"]["alice"]
        .patch("/api/v1/shifts/" + shift["id"], json={**body, "version": 2})
        .status_code
        == 403
    )
    new = r.json()["requirements"][0]["id"]
    assert (
        post(
            c,
            "/schedules/" + fixture["schedule"] + "/assignments",
            {
                "version": 1,
                "employee_id": fixture["employees"][0],
                "requirement_id": new,
            },
        ).status_code
        == 200
    )
    assert (
        c.patch(
            "/api/v1/shifts/" + shift["id"], json={**body, "version": 2}
        ).status_code
        == 409
    )
