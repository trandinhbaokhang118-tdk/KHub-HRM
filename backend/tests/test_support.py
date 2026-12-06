from base64 import b64encode
from datetime import timedelta
from io import BytesIO

from PIL import Image

from backend.app import support
from conftest import post
from test_admin_operations import admin_client


def test_support_feedback_image_history_and_code_scope(fixture, monkeypatch):
    owner = fixture["clients"]["manager"]
    alice = fixture["clients"]["alice"]
    bob = fixture["clients"]["bob"]
    code = post(alice, "/support/code", {})
    assert code.status_code == 200, code.text
    code = code.json()
    assert len(code["code"]) == 10
    assert post(alice, "/support/code", {}).json() == code
    assert post(owner, "/support/code", {}).status_code == 200

    picture = BytesIO()
    Image.new("RGB", (4, 4), "#245588").save(picture, "PNG")
    payload = {
        "kind": "bug",
        "description": "Nút tải báo cáo hiển thị sai.",
        "client_key": "test-feedback-image_42",
        "image_base64": b64encode(picture.getvalue()).decode(),
        "support_code": code["code"],
    }
    result = post(alice, "/support/feedback", payload)
    assert result.status_code == 201, result.text
    assert result.json()["has_image"]
    assert post(alice, "/support/feedback", payload).json() == result.json()
    assert (
        post(alice, "/support/feedback", {**payload, "kind": "suggestion"}).status_code
        == 409
    )
    assert post(bob, "/support/feedback", payload).status_code == 422
    assert owner.get("/api/v1/support/feedback").json() == []
    assert bob.get("/api/v1/support/feedback").json() == []
    assert alice.get("/api/v1/support/feedback").json() == [result.json()]
    assert alice.get("/api/v1/admin/support/feedback").status_code == 403
    admin, _ = admin_client(fixture["branch"])
    review = admin.get("/api/v1/admin/support/feedback", params={"code": code["code"]})
    assert review.status_code == 200, review.text
    assert review.json() == [result.json()]
    image_path = f"/api/v1/admin/support/feedback/{result.json()['id']}/image"
    assert bob.get(image_path).status_code == 403
    image = admin.get(image_path)
    assert image.status_code == 200
    assert image.headers["content-type"] == "image/jpeg"
    assert image.headers["cache-control"] == "no-store"

    monkeypatch.setattr(support, "CODE_TTL", timedelta(seconds=-1))
    assert (
        post(
            alice,
            "/support/feedback",
            {**payload, "client_key": "test-expired-code-42"},
        ).status_code
        == 422
    )
    assert post(alice, "/support/feedback", payload).json() == result.json()
