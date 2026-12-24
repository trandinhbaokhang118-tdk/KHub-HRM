"""One lazy PostgreSQL listener per API event loop. No report data on the wire."""

import asyncio
import logging
import threading
import time

import psycopg
from sqlalchemy.engine import make_url

from .config import DATABASE_URL


class AnalyticsFeed:
    channel = "khub_analytics"

    def __init__(self):
        self.clients = {}
        self.ready = False
        self.listener = None

    def decode(self, payload):
        if payload in {"sepay", "receipts", "accounts", "access"}:
            return payload, None
        return None

    def broadcast(self, stop, topic, recipients=None):
        if stop.is_set():
            return
        if topic == "ready":
            self.ready = True
        for queue, audience in self.clients.items():
            if recipients is not None:
                if isinstance(audience, frozenset):
                    if audience.isdisjoint(recipients):
                        continue
                elif audience not in recipients:
                    continue
            if queue.full():
                queue.get_nowait()
                queue.put_nowait("all")
            else:
                queue.put_nowait(topic)

    def listen(self, loop, stop):
        url = make_url(DATABASE_URL).set(drivername="postgresql")
        with psycopg.connect(
            url.render_as_string(hide_password=False),
            autocommit=True,
            connect_timeout=5,
        ) as conn:
            conn.execute(
                psycopg.sql.SQL("LISTEN {}").format(
                    psycopg.sql.Identifier(self.channel)
                )
            )
            loop.call_soon_threadsafe(self.broadcast, stop, "ready")
            while not stop.is_set():
                for event in conn.notifies(timeout=3):
                    decoded = self.decode(event.payload)
                    if decoded:
                        loop.call_soon_threadsafe(self.broadcast, stop, *decoded)
                    if stop.is_set():
                        return

    async def run(self):
        stop = threading.Event()
        try:
            await asyncio.to_thread(self.listen, asyncio.get_running_loop(), stop)
        except psycopg.Error:
            logging.getLogger(__name__).warning(
                "Listener unavailable for %s", self.channel
            )
        finally:
            stop.set()
            if self.listener is asyncio.current_task():
                self.ready = False
                self.listener = None
                for queue in self.clients:
                    if queue.full():
                        queue.get_nowait()
                    queue.put_nowait("offline")

    async def events(self, expires, audience=None):
        queue = asyncio.Queue(maxsize=8)
        self.clients[queue] = audience
        if self.listener is None:
            self.listener = asyncio.create_task(self.run())
        if self.ready:
            queue.put_nowait("ready")
        try:
            while time.time() < expires:
                try:
                    topic = await asyncio.wait_for(queue.get(), timeout=10)
                except asyncio.TimeoutError:
                    yield ": heartbeat\n\n"
                    continue
                if topic == "offline" or time.time() >= expires:
                    return
                yield f"data: {topic}\n\n"
        finally:
            self.clients.pop(queue, None)
            if not self.clients and self.listener:
                self.listener.cancel()
                self.listener = None
                self.ready = False


feed = AnalyticsFeed()
