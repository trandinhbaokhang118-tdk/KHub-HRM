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
