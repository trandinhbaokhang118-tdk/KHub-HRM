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
    r = post(c, "/shift-templates", body)
    assert r.status_code == 201, r.text
    template = r.json()
    assert post(c, "/shift-templates", body).status_code == 409
    assert fixture["clients"]["alice"].get("/api/v1/shift-templates").status_code == 403
    updated = {**body, "name": "Mẫu sửa", "version": 1}
    assert (
        c.patch("/api/v1/shift-templates/" + template["id"], json=updated).status_code
        == 200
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
