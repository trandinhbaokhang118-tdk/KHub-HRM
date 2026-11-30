from backend.app.domain import buckets, covered, compatible
from backend.app.optimizer import solve
from backend.app import ai
import json
import pytest


def test_midnight_and_week_split():
    shift = {
        "start_at": "2030-01-06T22:00:00+07:00",
        "end_at": "2030-01-07T02:00:00+07:00",
    }
    assert buckets(shift) == {"2030-01-06": 120, "2030-01-07": 120}
    assert buckets(shift, True) == {"2029-12-31": 120, "2030-01-07": 120}
    assert covered(
        [
            {"start_at": shift["start_at"], "end_at": "2030-01-07T00:00:00+07:00"},
            {"start_at": "2030-01-07T00:00:00+07:00", "end_at": shift["end_at"]},
        ],
        shift,
    )
    assert not compatible(
        shift, {"start_at": shift["end_at"], "end_at": "2030-01-07T06:00:00+07:00"}, 1
    )


def simple_snapshot():
    return {
        "employees": [
            {
                "id": "e",
                "active": True,
                "skills": {"skill": 1},
                "availability": [
                    {
                        "start_at": "2030-01-07T00:00:00Z",
                        "end_at": "2030-01-08T00:00:00Z",
                    }
                ],
                "weekly_minutes": 2400,
                "target_minutes": 1200,
                "preferences": [],
            }
        ],
        "shifts": [
            {
                "id": "s",
                "start_at": "2030-01-07T01:00:00Z",
                "end_at": "2030-01-07T05:00:00Z",
                "requirements": [
                    {"id": "r", "label": "req", "headcount": 2, "skills": {"skill": 1}}
                ],
            }
        ],
        "rest_minutes": 0,
        "daily_minutes": 480,
        "base": [],
        "locked": [],
    }


def test_solver_infeasible_diagnostic_and_no_double_skill_count():
    snap = simple_snapshot()
    assert solve(snap, 1)["solver_status"] == "INFEASIBLE"
    snap["diagnostic"] = True
    result = solve(snap, 1)
    assert (
        len(result["assignments"]) == 1
        and result["validation"]["shortage"][0]["missing"] == 1
    )
    snap["shifts"][0]["requirements"].append(
        {"id": "r2", "headcount": 1, "skills": {"skill": 1}}
    )
    assert len(solve(snap, 1)["assignments"]) == 1


@pytest.mark.parametrize(
    "candidate,reason,expected_mode",
    [
        ("BAD", "AVAILABLE", "fallback"),
        ("C1", "PREFERRED", "fallback"),
        ("C1", "AVAILABLE", "online"),
    ],
)
def test_ai_provider_validates_ids_and_grounded_reasons(
    monkeypatch, candidate, reason, expected_mode
):
    monkeypatch.setattr(ai, "AI_BASE_URL", "https://provider.test/v1")
    monkeypatch.setattr(ai, "AI_API_KEY", "test")
    monkeypatch.setattr(ai, "AI_MODEL", "test")

    class Response:
        content = b"valid"

        def raise_for_status(self):
            pass

        def json(self):
            return {
                "choices": [
                    {
                        "message": {
                            "content": json.dumps(
                                {
                                    "candidates": [
                                        {"id": candidate, "reason_codes": [reason]}
                                    ]
                                }
                            )
                        }
                    }
                ]
            }

    class Client:
        def __init__(self, **kwargs):
            pass

        def __enter__(self):
            return self

        def __exit__(self, *args):
            pass

        def post(self, *args, **kwargs):
            payload = json.loads(kwargs["json"]["messages"][1]["content"])
            assert set(payload[0]) == {
                "id",
                "rule_score",
                "reason_codes",
                "allocated_minutes",
            }
            assert payload[0]["id"] == "C1"
            return Response()

    monkeypatch.setattr(ai.httpx, "Client", Client)
    snap = simple_snapshot()
    snap["shifts"][0]["requirements"][0]["headcount"] = 1
    result = ai.recommend(snap, [], "r")
    assert (
        result["mode"] == expected_mode
        and result["candidates"][0]["candidate_id"] == "e"
    )
