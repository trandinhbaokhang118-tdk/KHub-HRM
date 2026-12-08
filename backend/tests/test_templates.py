from conftest import post


def test_template_crud_and_concrete_shift_independence(fixture):
    c = fixture["clients"]["manager"]
    body = {
        "name": "Qua đêm",
        "start_minute": 1320,
        "end_minute": 120,
        "requirements": [
            {"label": "Phục vụ", "headcount": 1, "skills": {fixture["skill"]: 1}}
        ],
    }
    settings = {
        "break_start_minute": 1380,
        "break_end_minute": 60,
        "late_grace_minutes": 5,
        "early_grace_minutes": 10,
        "require_checkout": False,
        "overtime": True,
        "work_time_mode": "actual",
        "sort_order": 3,
        "active": False,
    }
    assert (
        post(
            c,
            "/shift-templates",
            {
                **body,
                "settings": {**settings, "break_end_minute": 180},
            },
        ).status_code
        == 422
    )
    assert (
        post(
            c,
            "/shift-templates",
            {
                **body,
                "settings": {**settings, "department_id": "unknown"},
            },
        ).status_code
        == 404
    )
    r = post(c, "/shift-templates", {**body, "settings": settings})
    assert r.status_code == 201, r.text
    template = r.json()
    assert template["settings"] == {"department_id": None, **settings}
    assert post(c, "/shift-templates", body).status_code == 409
    assert fixture["clients"]["alice"].get("/api/v1/shift-templates").status_code == 403
    updated = {**body, "name": "Mẫu sửa", "version": 1}
    assert (
        c.patch("/api/v1/shift-templates/" + template["id"], json=updated).status_code
        == 200
    )
    assert (
        c.get("/api/v1/shift-templates").json()[0]["settings"] == template["settings"]
    )
    assert (
        c.patch("/api/v1/shift-templates/" + template["id"], json=updated).status_code
        == 409
    )
    assert (
        c.delete("/api/v1/shift-templates/" + template["id"] + "?version=2").status_code
        == 200
    )
    assert len(c.get("/api/v1/periods/" + fixture["period"] + "/shifts").json()) == 2
