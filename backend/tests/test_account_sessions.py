from datetime import datetime, timedelta

from fastapi.testclient import TestClient
from backend.app import models as m
from backend.app.main import app
from backend.tests.conftest import PASSWORD, post


def test_session_has_fixed_seven_day_lifetime(fixture, monkeypatch):
    client = fixture["clients"]["alice"]
    rows = client.get("/api/v1/auth/sessions").json()
    current = next(row for row in rows if row["current"])
    start = datetime.fromisoformat(current["created_at"])
    end = datetime.fromisoformat(current["expires_at"])
    assert end - start == timedelta(days=7)
    for now in (start + timedelta(minutes=11), end - timedelta(seconds=1)):
        monkeypatch.setattr(m, "now", lambda: now)
        assert post(client, "/auth/refresh").status_code == 200
    monkeypatch.setattr(m, "now", lambda: end)
    assert post(client, "/auth/refresh").status_code == 401


def test_tab_resume_reuses_access_without_extending_or_replaying(fixture, monkeypatch):
    client = fixture["clients"]["alice"]
    url = "/api/v1/auth/refresh"
    headers = {"X-KHub-Resume": "1"}
    original = client.cookies.get("khub_refresh")
    now = m.now()
    for _ in range(5):
        response = client.post(url, headers=headers)
        assert response.status_code == 200
        assert response.json()["access_token"] == client.headers["Authorization"][7:]
        assert "set-cookie" not in response.headers
    monkeypatch.setattr(m, "now", lambda: now + timedelta(minutes=16))
    rotated = client.post(url, headers=headers)
    assert rotated.status_code == 200
    assert client.cookies.get("khub_refresh") != original
    resumed = client.post(url, headers=headers)
    assert resumed.json()["access_token"] == rotated.json()["access_token"]
    assert "set-cookie" not in resumed.headers
    with TestClient(app, headers={"Origin": "http://localhost:5173"}) as stale:
        stale.cookies.set("khub_refresh", original)
        assert stale.post(url, headers=headers).status_code == 401
    current = client.cookies.get("khub_refresh")
    assert post(client, "/auth/logout").status_code == 200
    client.cookies.set("khub_refresh", current)
    assert client.post(url, headers=headers).status_code == 401


def test_own_sessions_revoke_and_password(fixture):
    alice = fixture["clients"]["alice"]
    bob = fixture["clients"]["bob"]
    other = TestClient(app)
    other.headers["Origin"] = "http://localhost:5173"
    other.headers["User-Agent"] = "Mozilla/5.0 Windows Chrome/130.0"
    result = post(other, "/auth/login", {"login": "alice", "password": PASSWORD})
    assert result.status_code == 200
    other.headers["Authorization"] = "Bearer " + result.json()["access_token"]
    rows = other.get("/api/v1/auth/sessions").json()
    current = next(r for r in rows if r["current"])
    assert current["created_at"] and "Chrome" in current["user_agent"]
    assert len(rows) == 2
    foreign = bob.get("/api/v1/auth/sessions").json()[0]["id"]
    assert post(alice, f"/auth/sessions/{foreign}/revoke").status_code == 404
    assert post(alice, f"/auth/sessions/{current['id']}/revoke").status_code == 200
    assert other.get("/api/v1/auth/sessions").status_code == 401
    assert post(other, "/auth/refresh").status_code == 401
    assert bob.get("/api/v1/auth/sessions").status_code == 200
    assert (
        alice.put(
            "/api/v1/auth/password",
            json={"current_password": "wrong", "new_password": "New-Password-2030!"},
        ).status_code
        == 422
    )
    assert post(alice, "/auth/sessions/revoke-all").status_code == 200
    assert alice.get("/api/v1/me").status_code == 401
    assert post(alice, "/auth/refresh").status_code == 401
    assert bob.get("/api/v1/me").status_code == 200
    result = post(other, "/auth/login", {"login": "alice", "password": PASSWORD})
    other.headers["Authorization"] = "Bearer " + result.json()["access_token"]
    assert (
        other.put(
            "/api/v1/auth/password",
            json={"current_password": PASSWORD, "new_password": "New-Password-2030!"},
        ).status_code
        == 200
    )
    assert other.get("/api/v1/me").status_code == 401
    other.close()
