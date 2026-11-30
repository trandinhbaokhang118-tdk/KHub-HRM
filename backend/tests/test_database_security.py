from sqlalchemy import text
from backend.app import config
from backend.app.db import engine, get_db, SessionLocal
from backend.app.main import app
import pytest
from fastapi.testclient import TestClient


def test_database_connection_has_bounded_timeouts():
    with engine.connect() as conn:
        for name, milliseconds in [
            ("statement_timeout", config.DB_STATEMENT_TIMEOUT_MS),
            ("lock_timeout", config.DB_LOCK_TIMEOUT_MS),
            (
                "idle_in_transaction_session_timeout",
                config.DB_IDLE_TRANSACTION_TIMEOUT_MS,
            ),
        ]:
            actual = conn.scalar(text(f"SELECT current_setting('{name}')::interval"))
            assert actual.total_seconds() * 1000 == milliseconds


def test_actual_database_timeout_returns_safe_retryable_error(fixture):
    def timed_out_database():
        with SessionLocal.begin() as db:
            db.execute(text("SET LOCAL statement_timeout = '20ms'"))
            db.execute(text("SELECT pg_sleep(0.1)"))
            yield db

    app.dependency_overrides[get_db] = timed_out_database
    try:
        response = fixture["clients"]["alice"].get("/api/v1/me")
        assert response.status_code == 503
        assert response.json()["code"] == "DATABASE_UNAVAILABLE"
        assert response.json()["request_id"]
        assert response.headers["Retry-After"] == "5"
        assert response.headers["Cache-Control"] == "no-store"
        assert "pg_sleep" not in response.text
        assert "SELECT" not in response.text
    finally:
        app.dependency_overrides.pop(get_db, None)
    assert fixture["clients"]["alice"].get("/api/v1/me").status_code == 200


def test_production_refuses_privileged_database_runtime(monkeypatch):
    from backend.app import main

    monkeypatch.setattr(main, "ENV", "production")
    with pytest.raises(RuntimeError, match="runtime"):
        with TestClient(app):
            pass
