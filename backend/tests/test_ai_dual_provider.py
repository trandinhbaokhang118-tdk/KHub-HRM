import json
import httpx
import pytest
from backend.app import ai
from test_domain_solver_ai import simple_snapshot


@pytest.mark.parametrize(
    "first, second, expected, calls",
    [
        (200, 200, "gemini", 1),
        (429, 200, "groq", 2),
        (503, 200, "groq", 2),
        ("timeout", 200, "groq", 2),
        ("invalid", 200, "groq", 2),
        (503, 503, None, 2),
        (401, 200, None, 1),
        (400, 200, None, 1),
    ],
)
def test_dual_provider_bounded_failover(monkeypatch, first, second, expected, calls):
    monkeypatch.setattr(ai.config, "AI_PROVIDER_MODE", "gemini_groq")
    for name, value in [
        ("GEMINI_API_KEY", "synthetic-gemini"),
        ("GEMINI_MODEL", "test-gemini"),
        ("GROQ_API_KEY", "synthetic-groq"),
        ("GROQ_MODEL", "test-groq"),
    ]:
        monkeypatch.setattr(ai.config, name, value)
    seen = []
    original = httpx.Client

    def handle(request):
        seen.append(request.url.host)
        is_gemini = request.url.host == "generativelanguage.googleapis.com"
        assert request.url.host in {"generativelanguage.googleapis.com", "api.groq.com"}
        assert request.url.path == (
            "/v1beta/openai/chat/completions"
            if is_gemini
            else "/openai/v1/chat/completions"
        )
        assert request.headers["authorization"] == "Bearer synthetic-" + (
            "gemini" if is_gemini else "groq"
        )
        body = json.loads(request.content)
        assert body["messages"][0]["content"] == ai.SYSTEM_PROMPT
        assert body["model"] == ("test-gemini" if is_gemini else "test-groq")
        (candidate,) = json.loads(body["messages"][1]["content"])
        assert candidate["employee_code"] == "NV-TEST"
        assert candidate["employee_name"] == "Nhân viên mẫu"
        assert "email" not in candidate
        assert candidate["id"] == "C1"
        code = first if is_gemini else second
        if code == "timeout":
            raise httpx.ReadTimeout("synthetic timeout")
        if code == "invalid":
            content = '{"candidates": []}'
            code = 200
        else:
            content = json.dumps(
                {"candidates": [{"id": "C1", "reason_codes": ["AVAILABLE"]}]}
            )
        return httpx.Response(
            code, json={"choices": [{"message": {"content": content}}]}
        )

    monkeypatch.setattr(
        ai.httpx,
        "Client",
        lambda **kwargs: original(transport=httpx.MockTransport(handle)),
    )
    result = ai.recommend(
        simple_snapshot(),
        [],
        "r",
        employee_identity={
            "e": {
                "employee_code": "NV-TEST",
                "employee_name": "Nhân viên mẫu",
                "email": "test@example.test",
            },
            "ineligible": {"employee_code": "NV-OTHER"},
        },
    )
    assert len(seen) == calls
    assert result["provider"] == expected
    assert result["mode"] == ("online" if expected else "fallback")
    assert result["candidates"][0]["candidate_id"] == "e"


def test_missing_credentials_and_empty_candidates_do_not_call(monkeypatch):
    monkeypatch.setattr(ai.config, "AI_PROVIDER_MODE", "gemini_groq")
    monkeypatch.setattr(ai.config, "GEMINI_API_KEY", "")
    monkeypatch.setattr(ai.config, "GROQ_API_KEY", "")
    assert ai.configured_providers() == []
    result = ai.recommend(simple_snapshot(), [], "r")
    assert result["mode"] == "fallback" and result["provider"] is None
