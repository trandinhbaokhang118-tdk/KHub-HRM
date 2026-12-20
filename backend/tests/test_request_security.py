import asyncio
import os
from concurrent.futures import ThreadPoolExecutor
from uuid import uuid4

import pytest
from fastapi import HTTPException
from redis import Redis, RedisError
from starlette.requests import Request

from backend.app import cache, config
from backend.app.rate_limit import RateLimiter, client_address
from backend.app.request_guard import RequestGuard
from backend.app.schemas import Login, SkillCreate
from conftest import PASSWORD, post


def test_text_validation_preserves_password_and_vietnamese():
    assert Login(login=" alice ", password=" secret ").password == " secret "
    assert SkillCreate(name="  Pha chế O'Connor  ").name == "Pha chế O'Connor"
    for name in ["bad\x00text", "x" * 4001]:
        with pytest.raises(ValueError):
            SkillCreate(name=name)
    with pytest.raises(ValueError):
        Login(login="' OR 1=1 --", password=PASSWORD)


def test_sql_payload_does_not_change_query_scope(fixture):
    owner = fixture["clients"]["manager"]
    created = post(owner, "/skills", {"name": "Pha chế O'Connor"})
    assert created.status_code == 201, created.text
    assert any(
        row["name"] == "Pha chế O'Connor" for row in owner.get("/api/v1/skills").json()
    )
    result = owner.get(
        "/api/v1/employees", params={"q": "' OR 1=1; DROP TABLE users; --"}
    )
    assert result.status_code == 200
    assert result.json()["items"] == []
    assert result.json()["total"] == 0
    assert owner.get("/api/v1/employees", params={"q": "x" * 121}).status_code == 422
    assert owner.get("/api/v1/me").status_code == 200


def test_shared_ip_read_budgets(fixture, monkeypatch):
    from backend.app import request_guard

    monkeypatch.setattr(request_guard, "API_RATE_LIMIT", 1)
    monkeypatch.setattr(request_guard, "limiter", RateLimiter(lambda: None, False))
    alice, bob = [fixture["clients"][u] for u in ("alice", "bob")]
    path = "/api/v1/me"
    assert alice.get(path).status_code == 200
    blocked = alice.get(path)
    assert blocked.status_code == 429 and int(blocked.headers["Retry-After"]) > 0
    assert bob.get(path).status_code == 200
    # Invalid tokens share the unauthenticated IP quota.
    assert alice.get(path, headers={"Authorization": "Bearer bad"}).status_code == 401
    assert bob.get(path, headers={"Authorization": "Bearer invalid"}).status_code == 429


def test_login_limit_ignores_spoofed_forwarding_and_returns_retry(fixture):
    client = fixture["clients"]["alice"]
    for attempt in range(10):
        response = client.post(
            "/api/v1/auth/login",
            json={"login": "unknown", "password": PASSWORD},
            headers={
                "X-Forwarded-For": f"192.0.2.{attempt}",
                "X-KHub-Client-IP": f"192.0.2.{attempt}",
            },
        )
        assert response.status_code == 401
    response = client.post(
        "/api/v1/auth/login", json={"login": "unknown", "password": PASSWORD}
    )
    assert response.status_code == 429
    assert int(response.headers["Retry-After"]) > 0
    assert response.headers["Cache-Control"] == "no-store"
    assert response.headers["Access-Control-Allow-Origin"] == config.ORIGIN
    assert "Retry-After" in response.headers["Access-Control-Expose-Headers"]


def test_host_body_and_schema_guards(fixture):
    client = fixture["clients"]["alice"]
    assert (
        client.get("/api/v1/me", headers={"Host": "attacker.example"}).status_code
        == 400
    )
    assert (
        client.post(
            "/api/v1/auth/login",
            content=b"x" * 1_000_001,
            headers={"Content-Type": "application/json"},
        ).status_code
        == 413
    )
    assert (
        client.post(
            "/api/v1/auth/login",
            content="login=alice",
            headers={"Content-Type": "text/plain"},
        ).status_code
        == 415
    )
    assert (
        client.post(
            "/api/v1/auth/login",
            json={"login": "alice", "password": PASSWORD, "role": "admin"},
        ).status_code
        == 422
    )


def test_refresh_limit_rotation_and_logout_revocation(fixture):
    from fastapi.testclient import TestClient
    from backend.app.main import app

    client = fixture["clients"]["alice"]
    old_cookie = client.cookies.get("khub_refresh")
    refreshed = client.post("/api/v1/auth/refresh")
    assert refreshed.status_code == 200
    assert client.cookies.get("khub_refresh") != old_cookie
    client.headers["Authorization"] = "Bearer " + refreshed.json()["access_token"]
    with TestClient(app) as stale:
        stale.headers["Origin"] = config.ORIGIN
        stale.cookies.set("khub_refresh", old_cookie)
        # The successful rotation already consumed one attempt for this token.
        for _ in range(9):
            assert stale.post("/api/v1/auth/refresh").status_code == 401
        limited = stale.post("/api/v1/auth/refresh")
        assert limited.status_code == 429
        assert int(limited.headers["Retry-After"]) > 0
    current_cookie = client.cookies.get("khub_refresh")
    assert client.post("/api/v1/auth/logout").status_code == 200
    assert client.get("/api/v1/me").status_code == 401
    with TestClient(app) as revoked:
        revoked.headers["Origin"] = config.ORIGIN
        revoked.cookies.set("khub_refresh", current_cookie)
        assert revoked.post("/api/v1/auth/refresh").status_code == 401


def test_trust_only_configured_proxy(monkeypatch):
    monkeypatch.setattr(config, "TRUSTED_PROXY_NETWORKS", ["172.30.0.10/32"])

    def request(peer):
        return Request(
            {
                "type": "http",
                "client": (peer, 123),
                "headers": [(b"x-khub-client-ip", b"192.0.2.8")],
            }
        )

    assert client_address(request("172.30.0.10")) == "192.0.2.8"
    assert client_address(request("172.30.0.11")) == "172.30.0.11"


def test_streamed_body_limit_and_timeout():
    async def run(slow=False):
        messages = []
        called = False

        async def downstream(scope, receive, send):
            nonlocal called
            called = True

        async def receive():
            if slow:
                await asyncio.sleep(1)
            return {"type": "http.request", "body": b"x" * 6, "more_body": True}

        async def send(message):
            messages.append(message)

        scope = {
            "type": "http",
            "path": "/test",
            "query_string": b"",
            "headers": [(b"content-length", b"0")],
            "method": "POST",
        }
        await RequestGuard(downstream, max_body=10, timeout=0.01)(scope, receive, send)
        assert not called
        assert messages[0]["status"] == (408 if slow else 413)

    asyncio.run(run())
    asyncio.run(run(True))


def test_limiter_fails_closed_when_redis_required():
    class Down:
        def eval(self, *args):
            raise RedisError("unavailable")

    for factory in [lambda: None, lambda: Down()]:
        with pytest.raises(HTTPException) as error:
            RateLimiter(factory, required=True).check("login", "account")
        assert error.value.status_code == 503
        assert error.value.headers["Retry-After"] == "5"


def test_local_limiter_atomic_threads():
    limit = RateLimiter(lambda: None, required=False)

    def attempt(_):
        try:
            limit.check("login", "account", maximum=10)
            return 200
        except HTTPException as error:
            return error.status_code

    with ThreadPoolExecutor(max_workers=16) as pool:
        results = list(pool.map(attempt, range(32)))
    assert results.count(200) == 10
    assert results.count(429) == 22


def test_cache_unavailable_or_corrupt_reads_database(monkeypatch):
    class Broken:
        def get(self, key):
            return '"not a list"'

        def set(self, *args, **kwargs):
            raise RedisError("unavailable")

    monkeypatch.setattr(cache, "redis_client", lambda: Broken())
    assert cache.reference_cache(
        "branch", 1, "skills", lambda: [{"id": "1", "name": "Phục vụ"}]
    ) == [{"id": "1", "name": "Phục vụ"}]


def test_cache_revision_branch_isolation_and_live_permission(fixture, monkeypatch):
    class MemoryCache:
        def __init__(self):
            self.values = {}
            self.reads = 0

        def get(self, key):
            self.reads += 1
            return self.values.get(key)

        def set(self, key, value, ex):
            assert ex == 60
            self.values[key] = value

    store = MemoryCache()
    monkeypatch.setattr(cache, "redis_client", lambda: store)
    owner = fixture["clients"]["manager"]
    alice = fixture["clients"]["alice"]
    assert owner.get("/api/v1/skills").status_code == 200
    assert owner.get("/api/v1/skills").status_code == 200
    assert len(store.values) == 1
    assert post(owner, "/skills", {"name": "Kỹ năng mới"}).status_code == 201
    assert any(
        row["name"] == "Kỹ năng mới" for row in owner.get("/api/v1/skills").json()
    )
    assert len(store.values) == 2
    second = post(owner, "/branches", {"name": "Second cache branch"}).json()["id"]
    owner.headers["X-Branch-ID"] = second
    assert owner.get("/api/v1/skills").json() == []
    assert len(store.values) == 3
    owner.headers.pop("X-Branch-ID")
    grant = f"/api/v1/branches/{fixture['branch']}/managements/{fixture['users'][1]}"
    assert owner.put(grant, json={"active": True, "version": 0}).status_code == 200
    assert alice.get("/api/v1/shift-templates").status_code == 200
    assert owner.put(grant, json={"active": False, "version": 1}).status_code == 200
    reads = store.reads
    assert alice.get("/api/v1/shift-templates").status_code == 403
    assert store.reads == reads


def test_template_cache_revision_updates_and_rolls_back(fixture, monkeypatch):
    monkeypatch.setattr(cache, "redis_client", lambda: None)
    client = fixture["clients"]["manager"]
    revision = client.get("/api/v1/me").json()["branch"]["revision"]
    body = {
        "name": "Ca sáng",
        "start_minute": 480,
        "end_minute": 720,
        "requirements": [
            {"label": "Phục vụ", "headcount": 1, "skills": {fixture["skill"]: 1}}
        ],
    }
    created = post(client, "/shift-templates", body)
    assert created.status_code == 201, created.text
    template = created.json()
    assert client.get("/api/v1/me").json()["branch"]["revision"] == revision + 1
    body["name"] = "Ca sáng mới"
    response = client.patch(
        f"/api/v1/shift-templates/{template['id']}", json={**body, "version": 1}
    )
    assert response.status_code == 200, response.text
    assert client.get("/api/v1/me").json()["branch"]["revision"] == revision + 2
    assert (
        client.patch(
            f"/api/v1/shift-templates/{template['id']}", json={**body, "version": 1}
        ).status_code
        == 409
    )
    assert client.get("/api/v1/me").json()["branch"]["revision"] == revision + 2
    assert (
        client.delete(f"/api/v1/shift-templates/{template['id']}?version=2").status_code
        == 200
    )
    assert client.get("/api/v1/me").json()["branch"]["revision"] == revision + 3


@pytest.mark.skipif(
    not os.getenv("TEST_REDIS_URL"),
    reason="Requires isolated real Redis TEST_REDIS_URL",
)
def test_real_redis_shared_atomic_window_and_acl(monkeypatch):
    client = Redis.from_url(
        os.environ["TEST_REDIS_URL"],
        username="app",
        password=os.getenv("TEST_REDIS_PASSWORD"),
        decode_responses=True,
        protocol=2,
    )
    prefix = "khub:test:" + uuid4().hex + ":"
    limits = [
        RateLimiter(lambda: client, required=True, prefix=prefix) for _ in range(2)
    ]

    def attempt(index):
        try:
            limits[index % 2].check("login", "shared-account", maximum=10)
            return 200
        except HTTPException as error:
            return error.status_code

    with ThreadPoolExecutor(max_workers=16) as pool:
        results = list(pool.map(attempt, range(32)))
    assert results.count(200) == 10
    assert results.count(429) == 22
    with pytest.raises(RedisError):
        client.config_get("*")
    monkeypatch.setattr(cache, "redis_client", lambda: client)
    monkeypatch.setattr(config, "REDIS_PREFIX", prefix)
    loads = []

    def load():
        loads.append(True)
        return [{"id": "1", "name": "Phục vụ"}]

    assert cache.reference_cache("branch-a", 1, "skills", load)[0]["name"] == "Phục vụ"
    assert cache.reference_cache("branch-a", 1, "skills", load)[0]["name"] == "Phục vụ"
    assert len(loads) == 1
    cache.reference_cache("branch-a", 2, "skills", load)
    cache.reference_cache("branch-b", 1, "skills", load)
    assert len(loads) == 3
    assert 0 < client.ttl(prefix + "ref:v1:branch-a:1:skills") <= 60
    client.close()
