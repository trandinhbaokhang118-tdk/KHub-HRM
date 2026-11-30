from conftest import post


def test_scoped_long_content_limits_and_security_guards(fixture):
    owner = fixture["clients"]["manager"]
    template = post(
        owner,
        "/contract-templates",
        {"kind": "main", "title": "Mẫu dài", "body": "x" * 4001},
    )
    assert template.status_code == 201, template.text
    changed = owner.put(
        f"/api/v1/contract-templates/{template.json()['id']}",
        json={"version": 1, "title": "Mẫu dài", "body": "x" * 100000, "active": True},
    )
    assert changed.status_code == 200
    assert len(changed.json()["body"]) == 100000
    contract = post(
        owner,
        "/contracts",
        {
            "employee_id": fixture["employees"][0],
            "kind": "main",
            "title": "Hợp đồng dài",
            "body": "x" * 100000,
            "start_at": "2030-01-01T00:00:00+07:00",
        },
    )
    assert contract.status_code == 201, contract.text
    detail = owner.get(f"/api/v1/contracts/{contract.json()['id']}").json()
    assert len(detail["revisions"][0]["body"]) == 100000
    policy = post(
        owner,
        "/internal-posts",
        {"kind": "policy", "title": "Nội quy dài", "body": "x" * 100000},
    )
    assert policy.status_code == 201, policy.text
    update = owner.put(
        f"/api/v1/internal-posts/{policy.json()['id']}",
        json={"version": 1, "title": "Nội quy mới", "body": "y" * 4001},
    )
    assert update.status_code == 200
    assert (
        post(
            owner,
            "/internal-posts",
            {"kind": "policy", "title": "Quá dài", "body": "x" * 100001},
        ).status_code
        == 422
    )
    assert (
        post(
            owner,
            "/contract-templates",
            {"kind": "main", "title": "Quá dài", "body": "x" * 100001},
        ).status_code
        == 422
    )
    assert (
        post(
            owner,
            "/internal-posts",
            {"kind": "policy", "title": "Control", "body": "valid\x00invalid"},
        ).status_code
        == 422
    )
    assert (
        post(
            owner,
            "/internal-posts",
            {
                "kind": "policy",
                "title": "Injection",
                "body": "valid",
                "text_limits": {"body": 999999},
            },
        ).status_code
        == 422
    )
    job = post(
        owner,
        "/recruitment/posts",
        {"title": "Tin dài", "position": "Nhân viên", "description": "x" * 10000},
    )
    assert job.status_code == 201
    assert (
        post(
            owner,
            "/recruitment/posts",
            {
                "title": "Tin quá dài",
                "position": "Nhân viên",
                "description": "x" * 10001,
            },
        ).status_code
        == 422
    )
    # Ordinary fields keep their existing limits, despite the body-only overrides.
    assert (
        post(
            owner,
            "/incidents",
            {
                "employee_id": fixture["employees"][0],
                "title": "Incident",
                "description": "x" * 4001,
                "occurred_at": "2025-01-01T00:00:00+07:00",
                "estimated_vnd": 0,
            },
        ).status_code
        == 422
    )
