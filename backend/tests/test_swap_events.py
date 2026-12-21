import asyncio
import time
from builtins import anext

from sqlalchemy import func, select

from conftest import assign_all, post
from backend.app import models as m
from backend.app.db import SessionLocal
from backend.app.swap_events import SwapFeed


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
