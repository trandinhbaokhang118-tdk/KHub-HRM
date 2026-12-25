from conftest import post


def test_suggest_select_save_reload(fixture):
    c = fixture["clients"]["manager"]
    sid = fixture["schedule"]
    rid = fixture["requirements"][0]

    def reload():
        r = c.get(f"/api/v1/periods/{fixture['period']}/schedules")
        assert r.status_code == 200
        return next(x for x in r.json() if x["id"] == sid)

    assert reload()["assignments"] == []
    result = post(c, "/recommendations", {"schedule_id": sid, "requirement_id": rid})
    assert result.status_code == 200
    choices = result.json()["candidates"]
    assert len(choices) == 3
    chosen = choices[1]["candidate_id"]
    assert reload()["assignments"] == []
    data = {"version": 1, "employee_id": chosen, "requirement_id": rid, "locked": True}
    path = f"/schedules/{sid}/assignments"
    assert post(c, path, data).status_code == 200
    assert post(c, path, data).status_code == 409
    saved = reload()
    (row,) = saved["assignments"]
    assert row["employee_id"] == chosen and row["requirement_id"] == rid
    assert row["locked"] and saved["state"] == "draft"
    assert all(
        fixture["clients"][k].get("/api/v1/me/schedule").json() == []
        for k in ("alice", "bob")
    )
