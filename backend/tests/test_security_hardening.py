from types import SimpleNamespace
from concurrent.futures import ThreadPoolExecutor
from threading import Event, Lock

import pytest
from fastapi import HTTPException
from sqlalchemy import literal, select

from backend.app import security
from backend.app.db import engine


def test_hash_and_verify_share_budget_and_release_on_error(monkeypatch):
    entered = Event()
    release = Event()
    lock = Lock()
    count = 0

    def blocked_hash(password):
        nonlocal count
        with lock:
            count += 1
            if count == 4:
                entered.set()
        assert release.wait(10)
        return "encoded"

    monkeypatch.setattr(security, "hasher", SimpleNamespace(hash=blocked_hash))
    with ThreadPoolExecutor(max_workers=4) as pool:
        jobs = [pool.submit(security.hash_password, "test") for _ in range(4)]
        try:
            assert entered.wait(10)
            for operation in [
                lambda: security.hash_password("test"),
                lambda: security.verify_password("encoded", "test"),
            ]:
                with pytest.raises(HTTPException) as error:
                    operation()
                assert error.value.status_code == 503
                assert error.value.headers["Retry-After"] == "1"
        finally:
            release.set()
        assert [job.result() for job in jobs] == ["encoded"] * 4

    def broken(password):
        raise RuntimeError("hash failed")

    monkeypatch.setattr(security, "hasher", SimpleNamespace(hash=broken))
    with pytest.raises(RuntimeError):
        security.hash_password("test")
    monkeypatch.setattr(
        security, "hasher", SimpleNamespace(hash=lambda password: "recovered")
    )
    assert security.hash_password("test") == "recovered"


@pytest.mark.parametrize(
    "query", ["%", "_", "\\%", "\\_", "/%", "O'Connor", "' OR 1=1 --"]
)
def test_postgres_literal_search(query):
    with engine.connect() as conn:
        assert conn.scalar(
            select(
                literal("prefix" + query + "suffix").icontains(query, autoescape=True)
            )
        )
        assert not conn.scalar(
            select(literal("unrelated value").icontains(query, autoescape=True))
        )


def test_employee_search_special_characters_are_literal(fixture):
    client = fixture["clients"]["manager"]
    for query in ["%", "_", "\\%", "\\_", "/%", "' OR 1=1 --"]:
        response = client.get("/api/v1/employees", params={"q": query})
        assert response.status_code == 200
        assert response.json()["total"] == 0
