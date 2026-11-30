"""Redis is disposable cache, never a source of identity or business decisions."""

import json
import logging
from functools import lru_cache
from redis import Redis, RedisError
from redis.backoff import NoBackoff
from redis.retry import Retry
from . import config

log = logging.getLogger("khub")


@lru_cache(maxsize=1)
def redis_client():
    if not config.REDIS_URL:
        return None
    return Redis.from_url(
        config.REDIS_URL,
        username=config.REDIS_USERNAME,
        password=config.REDIS_PASSWORD,
        socket_connect_timeout=0.3,
        socket_timeout=0.3,
        max_connections=32,
        health_check_interval=30,
        retry=Retry(NoBackoff(), 0),
        decode_responses=True,
        protocol=2,
    )


def reference_cache(branch_id, revision, kind, load):
    # Caller must authenticate/authorize against PostgreSQL before accessing cache.
    key = f"{config.REDIS_PREFIX}ref:v1:{branch_id}:{revision}:{kind}"
    client = redis_client()
    if client is not None:
        try:
            value = client.get(key)
            if value is not None:
                parsed = json.loads(value)
                if isinstance(parsed, list) and all(
                    isinstance(row, dict) for row in parsed
                ):
                    return parsed
                raise ValueError("Invalid reference cache shape")
        except (RedisError, ValueError, TypeError):
            log.warning("Reference cache unavailable; reading PostgreSQL")
    value = load()
    if client is not None:
        try:
            encoded = json.dumps(value, ensure_ascii=False, separators=(",", ":"))
            if len(encoded.encode("utf-8")) <= 131072:
                client.set(key, encoded, ex=60)
        except (RedisError, ValueError, TypeError):
            log.warning("Reference cache write unavailable")
    return value
