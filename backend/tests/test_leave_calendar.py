from datetime import timedelta
from conftest import post
from test_leave import prepare


def test_batch_leave_is_atomic_and_owned(fixture):
    kind, start, end = prepare(fixture)
    alice = fixture["clients"]["alice"]
    interval = {"start_at":start.isoformat(), "end_at":end.isoformat()}
    payload = {"type_id":kind,"reason":"Giải trình nghỉ thay kỳ","intervals":[interval,interval]}
    response = post(alice,"/leave-requests/batch",payload)
    assert response.status_code == 409, response.text
    assert alice.get("/api/v1/leave-requests").json()["total"] == 0
    payload["intervals"][1] = {"start_at":(start+timedelta(days=2)).isoformat(),"end_at":(end+timedelta(days=2)).isoformat()}
    response = post(alice,"/leave-requests/batch",payload)
    assert response.status_code == 201, response.text
    assert len(response.json()["items"]) == 2
    requests = alice.get("/api/v1/leave-requests").json()
    assert requests["total"] == 2
    assert all(row["status"] == "pending" for row in requests["items"])
    assert fixture["clients"]["bob"].get("/api/v1/leave-requests").json()["total"] == 0
