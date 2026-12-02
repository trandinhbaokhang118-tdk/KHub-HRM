from backend.tests.test_organizations import admin
from concurrent.futures import ThreadPoolExecutor

import pytest
from fastapi.testclient import TestClient
from sqlalchemy import text
from sqlalchemy.exc import IntegrityError
from backend.app.db import SessionLocal
from backend.app.main import app


def test_platform_settings_scope_version_and_public_whitelist(fixture):
    owner = fixture["clients"]["manager"]
    assert owner.get("/api/v1/admin/settings").status_code == 403
    platform, _ = admin(fixture)
    current = platform.get("/api/v1/admin/settings")
    assert current.status_code == 200, current.text
    payload = {**current.json(), "reason": "Update public homepage for testing"}
    payload.pop("updated_at")
    payload["homepage"] = {
        "title": "A clear platform homepage",
        "subtitle": "Manage the business with verified information.",
        "accent": "teal",
    }
    assert owner.put("/api/v1/admin/settings", json=payload).status_code == 403
    bad = {
        **payload,
        "homepage": {**payload["homepage"], "html": "<script>bad</script>"},
    }
    assert platform.put("/api/v1/admin/settings", json=bad).status_code == 422
    response = platform.put("/api/v1/admin/settings", json=payload)
    assert response.status_code == 200, response.text
    assert response.json()["version"] == 1
    assert platform.put("/api/v1/admin/settings", json=payload).status_code == 409
    public = owner.get("/api/v1/public/site-settings").json()
    assert set(public) == {"homepage"}
    assert all(
        public["homepage"][key] == value for key, value in payload["homepage"].items()
    )
    history = platform.get("/api/v1/admin/settings/history").json()["items"]
    assert len(history) == 1
    assert history[0]["changed_fields"] == ["homepage"]
    assert "actor_id" not in history[0]


def test_visual_builder_whitelist_and_roundtrip(fixture):
    platform, _ = admin(fixture)
    current = platform.get("/api/v1/admin/settings").json()
    payload = {key: value for key, value in current.items() if key != "updated_at"}
    payload["reason"] = "Publish visual homepage changes"
    for field, value in (
        ("heading_size", 200),
        ("body_size", True),
        ("background_color", "url(javascript:alert(1))"),
        ("font", "https://external.example/font"),
        ("section_order", ["hero"] * 8),
        ("hidden_sections", ["hero"]),
        ("html", "<script>alert(1)</script>"),
    ):
        invalid = {**payload, "homepage": {**payload["homepage"], field: value}}
        assert platform.put("/api/v1/admin/settings", json=invalid).status_code == 422
    payload["homepage"] = {
        **payload["homepage"],
        "heading_size": 60,
        "font": "serif",
        "banner_color": "#123456",
        "section_order": list(reversed(payload["homepage"]["section_order"])),
        "hidden_sections": ["models"],
    }
    response = platform.put("/api/v1/admin/settings", json=payload)
    assert response.status_code == 200, response.text
    public = platform.get("/api/v1/public/site-settings").json()["homepage"]
    assert public["section_order"] == payload["homepage"]["section_order"]
    assert public["banner_color"] == "#123456"
    assert public["heading_size"] == 60
    assert (
        platform.put(
            "/api/v1/admin/settings",
            json=payload,
            headers={"Origin": "https://untrusted.example"},
        ).status_code
        == 403
    )


def test_settings_concurrent_writes_and_immutable_history(fixture):
    platform, _ = admin(fixture)
    current = platform.get("/api/v1/admin/settings").json()
    payload = {**current, "reason": "Concurrent platform settings review"}
    payload.pop("updated_at")
    payload["homepage"] = {**payload["homepage"], "title": "Concurrent settings title"}

    def write(_):
        with TestClient(app) as concurrent:
            concurrent.headers.update(platform.headers)
            return concurrent.put("/api/v1/admin/settings", json=payload).status_code

    with ThreadPoolExecutor(max_workers=2) as pool:
        assert sorted(pool.map(write, range(2))) == [200, 409]
    assert (
        platform.get("/api/v1/admin/settings/history").json()["items"][0]["version"]
        == 1
    )
    for statement in (
        "UPDATE platform_settings_changes SET reason = 'tampered'",
        "DELETE FROM platform_settings_changes",
    ):
        with pytest.raises(IntegrityError), SessionLocal.begin() as db:
            db.execute(text(statement))
