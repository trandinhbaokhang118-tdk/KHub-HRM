"""Atomic, shared sliding-window limits; bounded single-process fallback for dev."""

from collections import deque
from hashlib import sha256
from ipaddress import ip_address, ip_network
from math import ceil
from threading import Lock
import secrets
import time
from fastapi import HTTPException
from redis import RedisError
from . import config
from .cache import redis_client

SLIDING_WINDOW = """
local t = redis.call('TIME')
local now = tonumber(t[1]) * 1000 + math.floor(tonumber(t[2]) / 1000)
local span = tonumber(ARGV[1])
local maximum = tonumber(ARGV[2])
redis.call('ZREMRANGEBYSCORE', KEYS[1], '-inf', now - span)
if redis.call('ZCARD', KEYS[1]) >= maximum then
    local oldest = redis.call('ZRANGE', KEYS[1], 0, 0, 'WITHSCORES')
    return {0, math.max(1, math.ceil((tonumber(oldest[2]) + span - now) / 1000))}
end
redis.call('ZADD', KEYS[1], now, ARGV[3])
redis.call('PEXPIRE', KEYS[1], span)
return {1, 0}
"""


class RateLimiter:
    def __init__(self, client_factory=redis_client, required=None, prefix=None):
        self.client_factory = client_factory
        self.required = config.REDIS_REQUIRED if required is None else required
        self.prefix = config.REDIS_PREFIX if prefix is None else prefix
        self.local = {}
        self.lock = Lock()

    def clear(self):
        # Tests/dev only: never flush shared Redis or other applications.
        with self.lock:
            self.local.clear()

    def check(self, scope, identifier, maximum=10, seconds=60):
        digest = sha256(identifier.encode()).hexdigest()
        key = f"{self.prefix}limit:{scope}:{digest}"
        client = self.client_factory()
        if client is not None:
            try:
                allowed, retry = client.eval(
                    SLIDING_WINDOW,
                    1,
                    key,
                    seconds * 1000,
                    maximum,
                    secrets.token_hex(16),
                )
            except RedisError:
                if self.required:
                    raise HTTPException(
                        503,
                        "Lớp bảo vệ đang tạm gián đoạn. Hãy thử lại sau.",
                        headers={"Retry-After": "5"},
                    ) from None
                allowed, retry = self._local(key, maximum, seconds)
        elif self.required:
            raise HTTPException(
                503, "Lớp bảo vệ chưa sẵn sàng.", headers={"Retry-After": "5"}
            )
        else:
            allowed, retry = self._local(key, maximum, seconds)
        if not allowed:
            raise HTTPException(
                429,
                "Thao tác quá nhiều. Vui lòng chờ rồi thử lại.",
                headers={"Retry-After": str(retry)},
            )

    def _local(self, key, maximum, seconds):
        now = time.monotonic()
        with self.lock:
            queue = self.local.get(key)
            if queue is None:
                if len(self.local) >= 10000:
                    self.local = {
                        k: q for k, q in self.local.items() if q and q[-1] > now - 60
                    }
                if len(self.local) >= 10000:
                    return False, 60
                queue = self.local.setdefault(key, deque())
            while queue and queue[0] <= now - seconds:
                queue.popleft()
            if len(queue) >= maximum:
                return False, max(1, ceil(queue[0] + seconds - now))
            queue.append(now)
            return True, 0


limiter = RateLimiter()


def client_address(request):
    peer = request.client.host if request.client else "unknown"
    try:
        trusted = any(
            ip_address(peer) in ip_network(n) for n in config.TRUSTED_PROXY_NETWORKS
        )
        if trusted:
            return str(ip_address(request.headers.get("x-khub-client-ip", peer)))
    except ValueError:
        pass
    return peer


def auth_limit(request, scope, identifier):
    # Scope is fixed by code, never an arbitrary user-provided key prefix.
    limiter.check("auth-ip", client_address(request), config.AUTH_IP_RATE_LIMIT)
    limiter.check(scope, identifier)
