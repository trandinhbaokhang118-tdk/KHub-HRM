"""One lazy PostgreSQL listener per API event loop. No report data on the wire."""

import asyncio
import logging
import threading
import time

import psycopg
from sqlalchemy.engine import make_url

from .config import DATABASE_URL


class AnalyticsFeed:
    def __init__(self):
        self.clients = set()
        self.ready = False
        self.listener = None

    def broadcast(self, stop, topic):
        if stop.is_set():
            return
        if topic == "ready":
            self.ready = True
        for queue in self.clients:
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
            conn.execute("LISTEN khub_analytics")
            loop.call_soon_threadsafe(self.broadcast, stop, "ready")
            while not stop.is_set():
                for event in conn.notifies(timeout=3):
                    if event.payload in {"sepay", "receipts", "accounts"}:
                        loop.call_soon_threadsafe(self.broadcast, stop, event.payload)
                    if stop.is_set():
                        return

    async def run(self):
        stop = threading.Event()
        try:
            await asyncio.to_thread(self.listen, asyncio.get_running_loop(), stop)
        except psycopg.Error:
            logging.getLogger(__name__).warning("Analytics listener unavailable")
        finally:
            stop.set()
            if self.listener is asyncio.current_task():
                self.ready = False
                self.listener = None
                for queue in self.clients:
                    if queue.full():
                        queue.get_nowait()
                    queue.put_nowait("offline")

    async def events(self, expires):
        queue = asyncio.Queue(maxsize=8)
        self.clients.add(queue)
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
            self.clients.discard(queue)
            if not self.clients and self.listener:
                self.listener.cancel()
                self.listener = None
                self.ready = False


feed = AnalyticsFeed()
