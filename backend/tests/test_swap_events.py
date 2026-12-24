import asyncio
import time
from builtins import anext

from sqlalchemy import func, select

from conftest import assign_all, post
from backend.app import models as m
from backend.app.db import SessionLocal
from backend.app.swap_events import SwapFeed
from backend.app.analytics_events import AnalyticsFeed
from backend.tests.test_action_permissions import role, grant


def test_swap_events_after_commit_across_replicas(fixture):
    assign_all(fixture)
    alice, bob, manager = [fixture["clients"][k] for k in ("alice", "bob", "manager")]
    branch = fixture["branch"]
    a, b, eve = fixture["employees"][:3]
    source = alice.get("/api/v1/me/schedule").json()[0]["assignment_id"]
    target = bob.get("/api/v1/me/schedule").json()[0]["assignment_id"]
    assert (
        alice.get(
            "/api/v1/swap-requests/events", headers={"X-Branch-ID": "foreign"}
        ).status_code
        == 403
    )

    async def check():
        first, second = SwapFeed(), SwapFeed()
        streams = [
            f.events(time.time() + 30, scope)
            for f, scope in (
                (first, (branch, a)),
                (second, (branch, b)),
                (second, (branch, None)),
                (first, (branch, eve)),
                (second, ("foreign", None)),
            )
        ]

        async def expect_change():
            for stream in streams[:3]:
                assert await anext(stream) == "data: swap\n\n"

        try:
            for stream in streams:
                assert await anext(stream) == "data: ready\n\n"
            created = await asyncio.to_thread(
                post,
                alice,
                "/swap-requests",
                {"source_id": source, "target_id": target, "reason": "Đổi ca kiểm thử"},
            )
            assert created.status_code == 201, created.text
            path = "/swap-requests/" + created.json()["id"]
            await expect_change()
            with SessionLocal() as db:
                row = db.get(m.Swap, created.json()["id"])
                row.status = "cancelled"
                db.flush()
                db.rollback()
            for client, action, version in [
                (bob, "accept", 1),
                (manager, "approve", 2),
            ]:
                result = await asyncio.to_thread(
                    post, client, path + "/" + action, {"version": version}
                )
                assert result.status_code == 200, result.text
                await expect_change()
            # A later committed marker fences all previous NOTIFY deliveries.
            with SessionLocal.begin() as db:
                db.execute(select(func.pg_notify(first.channel, f"{branch}:{a}:{b}")))
            await expect_change()
            for f in (first, second):
                assert all(q.empty() for q in f.clients)
            assert (
                alice.get("/api/v1/me/schedule").json()[0]["shift"]["id"]
                == fixture["shifts"][1]
            )
            assert (
                bob.get("/api/v1/me/schedule").json()[0]["shift"]["id"]
                == fixture["shifts"][0]
            )
        finally:
            for stream in streams:
                await stream.aclose()

    asyncio.run(asyncio.wait_for(check(), 25))


def test_draft_events_after_commit_scoped_to_readers(fixture):
    branch = fixture["branch"]
    sid = fixture["schedule"]
    manager = fixture["clients"]["manager"]
    employee = fixture["employees"][0]

    async def check():
        first, second = SwapFeed(), SwapFeed()
        readers = frozenset({(branch, None), ("draft", branch)})
        listeners = [
            first.events(time.time() + 30, readers),
            second.events(
                time.time() + 30, frozenset({(branch, employee), ("draft", branch)})
            ),
            first.events(time.time() + 30, frozenset({(branch, employee)})),
            second.events(time.time() + 30, frozenset({("draft", "foreign")})),
        ]
        try:
            for listener in listeners:
                assert await anext(listener) == "data: ready\n\n"
            with SessionLocal() as db:
                db.get(m.Schedule, sid).version += 1
                db.flush()
                db.rollback()
            response = await asyncio.to_thread(
                post,
                manager,
                f"/schedules/{sid}/assignments",
                {
                    "version": 1,
                    "employee_id": employee,
                    "requirement_id": fixture["requirements"][0],
                },
            )
            assert response.status_code == 200
            for listener in listeners[:2]:
                assert await anext(listener) == "data: draft\n\n"
            path = f"/api/v1/schedules/{sid}/assignments"
            assert (
                await asyncio.to_thread(manager.delete, path + "?version=1")
            ).status_code == 409
            assert (
                await asyncio.to_thread(manager.delete, path + "?version=2")
            ).status_code == 200
            for listener in listeners[:2]:
                assert await anext(listener) == "data: draft\n\n"
            with SessionLocal.begin() as db:
                db.execute(
                    select(func.pg_notify(first.channel, f"{branch}:{employee}:other"))
                )
            for listener in listeners[:3]:
                assert await anext(listener) == "data: swap\n\n"
            for feed in (first, second):
                assert all(q.empty() for q in feed.clients)
        finally:
            for listener in listeners:
                await listener.aclose()

    asyncio.run(asyncio.wait_for(check(), 25))


def test_publish_event_reaches_branch_only_after_commit(fixture):
    branch = fixture["branch"]

    async def check():
        first, second = SwapFeed(), SwapFeed()
        listeners = [
            feed.events(time.time() + 30, frozenset({("published", bid)}))
            for feed, bid in ((first, branch), (second, branch), (second, "other"))
        ]
        try:
            for listener in listeners:
                assert await anext(listener) == "data: ready\n\n"
            with SessionLocal() as db:
                db.get(m.Schedule, fixture["schedule"]).state = "published"
                db.flush()
                db.rollback()
            await asyncio.to_thread(assign_all, fixture)
            for listener in listeners[:2]:
                assert await anext(listener) == "data: published\n\n"
            with SessionLocal.begin() as db:
                db.execute(select(func.pg_notify(first.channel, f"published:{branch}")))
            for listener in listeners[:2]:
                assert await anext(listener) == "data: published\n\n"
            for feed in (first, second):
                assert all(q.empty() for q in feed.clients)
        finally:
            for listener in listeners:
                await listener.aclose()

    asyncio.run(asyncio.wait_for(check(), 25))


def test_access_events_and_visible_roles(fixture):
    branch, uid = fixture["branch"], fixture["users"][1]
    owner, employee = (fixture["clients"][k] for k in ("manager", "alice"))
    editor = role(fixture, ["employees.read"], "Editor")

    def verify(names):
        items = owner.get("/api/v1/employees?directory=true").json()["items"]
        row = next(e for e in items if e["id"] == fixture["employees"][0])
        assert row["access_roles"] == names
        assert employee.get("/api/v1/me").json()["access_roles"] == names
        if names:
            rows = employee.get("/api/v1/employees?directory=true").json()["items"]
            assert all("access_roles" not in e for e in rows)

    async def check():
        admin, first, second = AnalyticsFeed(), SwapFeed(), SwapFeed()
        streams = [
            admin.events(time.time() + 30),
            first.events(time.time() + 30, ("access-owner", branch)),
            second.events(time.time() + 30, ("access-user", uid)),
            first.events(time.time() + 30, ("access-owner", "foreign")),
            second.events(time.time() + 30, ("access-user", fixture["users"][2])),
        ]

        async def receive():
            for stream in streams[:3]:
                assert await anext(stream) == "data: access\n\n"
            for feed in (admin, first, second):
                assert all(q.empty() for q in feed.clients)

        try:
            for stream in streams:
                assert await anext(stream) == "data: ready\n\n"
            with SessionLocal() as db:
                db.add(m.BranchAccessEvent(
                    branch_id=branch, entity_kind="grant", entity_id=uid, version=1,
                    actor_id=fixture["users"][0], reason="Rollback test",
                    snapshot={"user_id": uid},
                ))
                db.flush()
                db.rollback()
            g = await asyncio.to_thread(grant, fixture, editor)
            await receive()
            await asyncio.to_thread(verify, ["Editor"])
            result = await asyncio.to_thread(
                owner.put, f"/api/v1/access/grants/{g['id']}",
                json={"version": 1, "active": False, "reason": "Remove access"},
            )
            assert result.status_code == 200
            await receive()
            await asyncio.to_thread(verify, [])
        finally:
            for stream in streams:
                await stream.aclose()

    asyncio.run(asyncio.wait_for(check(), 25))
