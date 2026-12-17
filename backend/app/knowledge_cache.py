"""Scoped exact and semantic cache for approved guide answers."""

import base64
import hmac
import json
import logging
import math
import re

from cryptography.fernet import Fernet, InvalidToken
from redis import RedisError
from sqlalchemy import select, update
from sqlalchemy.dialects.postgresql import insert
from sqlalchemy.exc import SQLAlchemyError

from . import config
from .cache import redis_client
from .db import SessionLocal
from .guide_intents import fixed_answer, intent
from .models import KnowledgeAnswer

log = logging.getLogger("khub")
REDIS_SECONDS = 3600
# Fixed slots bound the footprint on the Redis shared with rate limiting.
# A collision evicts only a guide entry and cannot decrypt as another answer.
SLOTS = 512
MAX_BYTES = 16384


def digest(context):
    return hmac.digest(config.SECRET.encode(), context, "sha256")


def cipher(key):
    return Fernet(base64.urlsafe_b64encode(digest(b"guide-value:" + key.encode())))


def similar(left, right):
    if not left or not right or len(left) != len(right):
        return False
    norm = math.hypot(*left) * math.hypot(*right)
    return bool(norm and sum(x * y for x, y in zip(left, right)) / norm >= 0.94)


class AnswerCache:
    def __init__(self, scope, question, documents, vectorize=None):
        self.question = question
        self.documents = documents
        self.action = intent(question)
        self.vectorize = vectorize
        self.vector = None
        prefix = json.dumps(scope).encode()
        self.key = digest(b"guide-key:" + prefix + question.encode()).hex()
        self.intent_key = (
            digest(b"guide-intent:" + prefix + self.action.encode()).hex()
            if self.action
            else None
        )
        self.redis_key = f"{config.REDIS_PREFIX}guide:v2:{int(self.key, 16) % SLOTS}"

    def warm(self, hit, layer):
        if layer != "redis":
            try:
                client = redis_client()
                if client is not None:
                    payload = cipher(self.key).encrypt(
                        json.dumps(hit, ensure_ascii=False).encode()
                    )
                    if len(payload) <= MAX_BYTES:
                        client.set(self.redis_key, payload.decode(), ex=REDIS_SECONDS)
            except (RedisError, ValueError):
                log.warning("Guide Redis write unavailable")
        return {**hit, "cached": True, "cache_layer": layer}

    def unpack(self, row):
        try:
            return json.loads(cipher(row.key).decrypt(row.payload.encode()))
        except (InvalidToken, ValueError):
            log.warning("Invalid guide store entry")
            return None

    def candidate(self, semantic=False):
        try:
            with SessionLocal() as db:
                if semantic:
                    row = db.scalar(
                        select(KnowledgeAnswer).where(
                            KnowledgeAnswer.intent_key == self.intent_key
                        )
                    )
                else:
                    row = db.get(KnowledgeAnswer, self.key)
                return self.unpack(row) if row else None
        except SQLAlchemyError:
            log.warning("Guide store read unavailable")
            return None

    def read(self):
        try:
            client = redis_client()
            payload = client.get(self.redis_key) if client is not None else None
            if payload:
                hit = json.loads(
                    cipher(self.key).decrypt(payload.encode(), ttl=REDIS_SECONDS)
                )
                return self.warm(hit, "redis")
        except InvalidToken:
            pass  # expired or another question occupies this slot
        except (RedisError, ValueError):
            log.warning("Guide Redis read unavailable")

        faq = fixed_answer(self.question.removeprefix("cách "), self.documents)
        if faq:
            return self.warm(faq, "faq")
        exact = self.candidate()
        if exact:
            return self.warm(exact["result"], "postgres")
        if not self.action:
            return None

        # Match only complete, approved action/object paraphrases. No fuzzy
        # match between two workflows even if their embeddings are identical.
        faq = fixed_answer(self.action, self.documents)
        if faq:
            return self.warm(faq, "semantic")
        candidate = self.candidate(semantic=True)
        if candidate:
            if self.vectorize:
                self.vector = self.vectorize(self.question)
                if not similar(self.vector, candidate["vector"]):
                    self.intent_key = None
                    return None
            return self.warm(candidate["result"], "semantic")
        return None

    def save(self, result):
        if self.action and result.get("sources"):
            result = {**result, "action": self.action}
        # A definition alone cannot answer a request for a procedure.
        if self.action or any(
            word in self.question for word in ("bước", "hướng dẫn", "cách ", "làm sao")
        ):
            if (
                len(
                    re.findall(
                        r"(?:^|\s)(?:bước\s*)?\d+[.):]\s", result["answer"], re.I
                    )
                )
                < 2
            ):
                return result
        if (
            result["mode"] not in ("online", "local")
            or not result["sources"]
            or result["retrieval"] == "keyword_fallback"
            or not result["answer"].strip()
            or any(source not in self.documents for source in result["sources"])
        ):
            return result
        if self.intent_key and self.vectorize and self.vector is None:
            self.vector = self.vectorize(self.question)
            if not self.vector:
                self.intent_key = None
        payload = (
            cipher(self.key)
            .encrypt(
                json.dumps(
                    dict(result=result, vector=self.vector), ensure_ascii=False
                ).encode()
            )
            .decode()
        )
        try:
            with SessionLocal.begin() as db:
                saved = db.scalar(
                    insert(KnowledgeAnswer)
                    .values(key=self.key, payload=payload, intent_key=self.intent_key)
                    .on_conflict_do_nothing()
                    .returning(KnowledgeAnswer.key)
                )
                if saved is None:
                    # Concurrent generations must agree with the committed winner.
                    row = db.get(KnowledgeAnswer, self.key)
                    if not row and self.intent_key:
                        row = db.scalar(
                            select(KnowledgeAnswer).where(
                                KnowledgeAnswer.intent_key == self.intent_key
                            )
                        )
                    if row:
                        winner = self.unpack(row)
                        if winner:
                            if (
                                row.key == self.key
                                or not self.vectorize
                                or similar(self.vector, winner["vector"])
                            ):
                                return winner["result"]
                            # A concurrent paraphrase failed the same cosine gate.
                            # Store only the exact answer, without an intent link.
                            db.execute(
                                insert(KnowledgeAnswer)
                                .values(key=self.key, payload=payload)
                                .on_conflict_do_nothing()
                            )
                            return result
                        if row.key == self.key:
                            db.execute(
                                update(KnowledgeAnswer)
                                .where(
                                    KnowledgeAnswer.key == self.key,
                                    KnowledgeAnswer.payload == row.payload,
                                )
                                .values(payload=payload)
                            )
        except SQLAlchemyError:
            log.warning("Guide store write unavailable")
        return result
