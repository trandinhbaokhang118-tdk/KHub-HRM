import base64
import json
import hashlib
import secrets
import struct
from datetime import datetime, timedelta
from concurrent.futures import ThreadPoolExecutor
import cbor2
import pytest
from cryptography.hazmat.primitives.asymmetric import ec
from cryptography.hazmat.primitives import hashes
from sqlalchemy import select, func, text
from sqlalchemy.exc import DBAPIError
from conftest import post, assign_all, PASSWORD
from backend.app import (
    models as m,
    attendance_face_provider as provider,
)
from backend.app.db import SessionLocal

REASON = "Đã đối chiếu công thực và sự kiện độc lập"


def enc(b):
    return base64.urlsafe_b64encode(b).decode().rstrip("=")


def dec(s):
    return base64.urlsafe_b64decode(s + "=" * (-len(s) % 4))


class Authenticator:
    def __init__(self):
        self.key = ec.generate_private_key(ec.SECP256R1())
        self.id = secrets.token_bytes(32)
        self.counter = 0

    def response(
        self, options, register=False, origin="http://localhost:5173", uv=True
    ):
        client = json.dumps(
            {
                "type": "webauthn.create" if register else "webauthn.get",
                "challenge": options["challenge"],
                "origin": origin,
            }
        ).encode()
        self.counter += 1
        auth = (
            hashlib.sha256(b"localhost").digest()
            + bytes([0x41 if register else 0x01 | (0x04 if uv else 0)])
            + struct.pack(">I", self.counter)
        )
        if register:
            # UP + UV + AT for a standards-compliant none attestation.
            auth = auth[:32] + bytes([0x45 if uv else 0x41]) + auth[33:]
            pub = self.key.public_key().public_numbers()
            cose = {
                1: 2,
                3: -7,
                -1: 1,
                -2: pub.x.to_bytes(32, "big"),
                -3: pub.y.to_bytes(32, "big"),
            }
            auth += (
                bytes(16)
                + struct.pack(">H", len(self.id))
                + self.id
                + cbor2.dumps(cose)
            )
            response = {
                "clientDataJSON": enc(client),
                "attestationObject": enc(
                    cbor2.dumps({"fmt": "none", "attStmt": {}, "authData": auth})
                ),
                "transports": ["internal"],
            }
        else:
            response = {
                "clientDataJSON": enc(client),
                "authenticatorData": enc(auth),
                "signature": enc(
                    self.key.sign(
                        auth + hashlib.sha256(client).digest(),
                        ec.ECDSA(hashes.SHA256()),
                    )
                ),
                "userHandle": None,
            }
        return {
            "id": enc(self.id),
            "rawId": enc(self.id),
            "type": "public-key",
            "response": response,
        }


def configure(f, face=False, location_only=False, monitor=False):
    data = {
        "version": 0,
        "active": True,
        "location_only": location_only,
        "monitor_presence": monitor,
        "outside_minutes": 1,
        "latitude": 10.0,
        "longitude": 106.0,
        "radius_m": 100,
        "accuracy_m": 30,
        "early_minutes": 30,
        "max_hours": 24,
        "require_face": face,
        "notice": "Thông báo thử nghiệm xử lý vị trí và camera có consent rõ ràng.",
        "password": PASSWORD,
        "reason": REASON,
    }
    r = f["clients"]["manager"].put("/api/v1/attendance-device/policy", json=data)
    assert r.status_code == 200, r.text
    return r.json()


def register(f, auth=None):
    auth = auth or Authenticator()
    c = f["clients"]["alice"]
    r = post(c, "/attendance-device/devices/options", {"password": PASSWORD})
    assert r.status_code == 200, r.text
    data = r.json()
    r = post(
        c,
        "/attendance-device/devices",
        {
            "challenge_id": data["challenge_id"],
            "credential": auth.response(data["options"], True),
            "label": "Passkey thử nghiệm",
        },
    )
    assert r.status_code == 201, r.text
    return auth


def setup(f, monkeypatch, face=False, with_passkey=True):
    with SessionLocal.begin() as db:
        branch = db.get(m.Branch, f["branch"])
        branch.wifi_ssid = "Company Staff"
        branch.wifi_bssid = "02:AA:BB:CC:DD:EE"
    published = assign_all(f)
    assignment = next(
        a for a in published["assignments"] if a["employee_id"] == f["employees"][0]
    )
    with SessionLocal() as db:
        start = db.scalar(
            select(m.ActiveAssignment.start_at).where(
                m.ActiveAssignment.assignment_id == assignment["id"]
            )
        )
    clock = [start + timedelta(minutes=1)]
    monkeypatch.setattr(m, "now", lambda: clock[0])
    configure(f, face)
    auth = register(f) if with_passkey else None
    return assignment["id"], clock, auth


def options(f, aid, action="in", sid=None):
    r = post(
        f["clients"]["alice"],
        "/attendance-device/challenge",
        {
            "action": action,
            "assignment_id": aid if action == "in" else None,
            "session_id": sid,
            "consent": "attendance-policy-v1",
        },
    )
    assert r.status_code == 200, r.text
    return r.json()


def proof(f, data, auth, clock, **extra):
    return {
        "challenge_id": data["challenge_id"],
        "credential": auth.response(data["options"], **extra),
        "wifi": {
            "ssid": "Company Staff",
            "bssid": "02:AA:BB:CC:DD:EE",
            "platform": "android",
        },
        "location": {
            "latitude": 10.0,
            "longitude": 106.0,
            "accuracy": 5,
            "timestamp": clock[0].isoformat(),
        },
    }


def test_real_webauthn_server_session_checkout_review_and_replay(fixture, monkeypatch):
    f = fixture
    aid, clock, auth = setup(f, monkeypatch)
    c = f["clients"]["alice"]
    data = options(f, aid)
    payload = proof(f, data, auth, clock)
    with ThreadPoolExecutor(max_workers=2) as pool:
        r = list(
            pool.map(lambda _: post(c, "/attendance-device/proof", payload), range(2))
        )
    assert sorted(x.status_code for x in r) == [201, 409]
    record = next(x.json() for x in r if x.status_code == 201)
    assert datetime.fromisoformat(record["start_at"]) == clock[0]
    assert (
        post(
            c, "/attendance-device/challenge", {"action": "in", "assignment_id": aid}
        ).status_code
        == 409
    )
    assert (
        f["clients"]["bob"].get("/api/v1/attendance-device/sessions").json()["total"]
        == 0
    )
    clock[0] += timedelta(hours=2)
    out = options(f, aid, "out", record["id"])
    out_proof = proof(f, out, auth, clock)
    out_proof.update(
        break_start=(clock[0] - timedelta(hours=1)).isoformat(),
        break_end=(clock[0] - timedelta(minutes=30)).isoformat(),
    )
    response = post(c, "/attendance-device/proof", out_proof)
    assert response.status_code == 201, response.text
    result = response.json()
    assert result["status"] == "pending"
    with SessionLocal() as db:
        assert db.scalar(select(func.count()).select_from(m.ApprovedWork)) == 0
    assert (
        post(
            c,
            f"/attendance/corrections/{result['correction_id']}/approve",
            {"version": 1, "reason": REASON},
        ).status_code
        == 403
    )
    approved = post(
        f["clients"]["manager"],
        f"/attendance/corrections/{result['correction_id']}/approve",
        {"version": 1, "reason": REASON},
    )
    assert approved.status_code == 200, approved.text
    report = (
        f["clients"]["manager"].get("/api/v1/hr-reports/devices?month=2030-01").json()
    )
    assert report["availability"] == "available" and len(report["items"]) == 2
    work = f["clients"]["manager"].get("/api/v1/attendance/work?month=2030-01").json()
    assert work["seconds"] == 5400
    with SessionLocal() as db:
        assert db.scalar(select(func.count()).select_from(m.ApprovedWork)) == 1
        assert db.scalar(select(func.count()).select_from(m.AttendanceEvent)) == 2
        with pytest.raises(DBAPIError):
            db.execute(text("UPDATE attendance_events SET kind='tamper'"))
            db.commit()
        db.rollback()
    assert (
        c.get("/api/v1/attendance-device/sessions").json()["items"][0]["status"]
        == "approved"
    )


def test_origin_uv_signature_gps_expiry_scope_and_revoke_fail_closed(
    fixture, monkeypatch
):
    f = fixture
    aid, clock, auth = setup(f, monkeypatch)
    c = f["clients"]["alice"]
    data = options(f, aid)
    for args in [{"origin": "https://evil.invalid"}, {"uv": False}]:
        assert (
            post(
                c, "/attendance-device/proof", proof(f, data, auth, clock, **args)
            ).status_code
            == 422
        )
    payload = proof(f, data, auth, clock)
    payload["location"]["longitude"] = 107
    assert post(c, "/attendance-device/proof", payload).status_code == 422
    payload = proof(f, data, auth, clock)
    payload["location"]["timestamp"] = (clock[0] - timedelta(seconds=61)).isoformat()
    assert post(c, "/attendance-device/proof", payload).status_code == 422
    payload = proof(f, data, auth, clock)
    payload["location"]["accuracy"] = 31
    assert post(c, "/attendance-device/proof", payload).status_code == 422
    assert (
        post(f["clients"]["bob"], "/attendance-device/proof", payload).status_code
        == 404
    )
    assert (
        post(
            c,
            f"/attendance-device/devices/{enc(auth.id)}/revoke",
            {"password": PASSWORD},
        ).status_code
        == 200
    )
    assert (
        post(c, "/attendance-device/proof", proof(f, data, auth, clock)).status_code
        == 403
    )
    # Invalid attempts have not created work or opened a session.
    with SessionLocal() as db:
        assert db.scalar(select(func.count()).select_from(m.AttendanceSession)) == 0
    auth = register(f)
    data = options(f, aid)
    clock[0] += timedelta(minutes=4)
    assert (
        post(c, "/attendance-device/proof", proof(f, data, auth, clock)).status_code
        == 409
    )


def test_abandon_preserves_event_without_creating_work_and_policy_stale(
    fixture, monkeypatch
):
    f = fixture
    aid, clock, auth = setup(f, monkeypatch)
    c = f["clients"]["alice"]
    data = options(f, aid)
    with SessionLocal.begin() as db:
        old = db.scalar(select(m.AttendancePolicy))
        db.add(
            m.AttendancePolicy(
                branch_id=f["branch"],
                version=2,
                config=old.config,
                actor_id=f["users"][0],
                reason=REASON,
            )
        )
    assert (
        post(c, "/attendance-device/proof", proof(f, data, auth, clock)).status_code
        == 409
    )
    data = options(f, aid)
    r = post(c, "/attendance-device/proof", proof(f, data, auth, clock))
    assert r.status_code == 201, r.text
    record = r.json()
    clock[0] += timedelta(hours=25)
    assert (
        post(
            c,
            "/attendance-device/challenge",
            {"action": "out", "session_id": record["id"]},
        ).status_code
        == 409
    )
    assert (
        post(
            f["clients"]["bob"],
            f"/attendance-device/sessions/{record['id']}/abandon",
            {"version": 1, "reason": REASON},
        ).status_code
        == 404
    )
    r = post(
        c,
        f"/attendance-device/sessions/{record['id']}/abandon",
        {"version": 1, "reason": REASON},
    )
    assert r.status_code == 200, r.text
    assert r.json()["status"] == "abandoned"
    with SessionLocal() as db:
        assert db.scalar(select(func.count()).select_from(m.WorkCorrection)) == 0


def test_face_missing_provider_consent_enroll_owner_review_and_erase(
    fixture, monkeypatch
):
    f = fixture
    aid, clock, auth = setup(f, monkeypatch, face=True)
    c = f["clients"]["alice"]
    monkeypatch.setattr(provider, "configured", lambda: False)
    assert (
        post(
            c, "/attendance-device/challenge", {"action": "in", "assignment_id": aid}
        ).status_code
        == 409
    )
    assert (
        post(
            c,
            "/attendance-device/face/enroll",
            {"password": PASSWORD, "consent": "wrong"},
        ).status_code
        == 422
    )
    assert (
        post(
            c,
            "/attendance-device/face/enroll",
            {"password": PASSWORD, "consent": "attendance-policy-v1"},
        ).status_code
        == 503
    )
    monkeypatch.setattr(provider, "configured", lambda: True)
    monkeypatch.setattr(
        provider,
        "start",
        lambda token: {
            "session_id": "provider-" + token,
            "region": "test",
            "credentials": {},
        },
    )
    image = b"provider-reference-test-only"
    calls = []

    def face_result(sid, reference=None):
        calls.append(reference)
        return image

    monkeypatch.setattr(provider, "result", face_result)
    r = post(
        c,
        "/attendance-device/face/enroll",
        {"password": PASSWORD, "consent": "attendance-policy-v1"},
    )
    assert r.status_code == 200, r.text
    cid = r.json()["challenge_id"]
    assert post(c, "/attendance-device/face/start/" + cid).status_code == 200
    r = post(
        c,
        "/attendance-device/face/enroll/finish",
        {"challenge_id": cid, "consent": "attendance-policy-v1"},
    )
    assert r.status_code == 201, r.text
    fid = r.json()["id"]
    with SessionLocal() as db:
        assert db.get(m.AttendanceFace, fid).image_encrypted != image.decode()
    data = {"version": 1, "password": PASSWORD, "reason": REASON}
    assert post(c, f"/attendance-device/faces/{fid}/approve", data).status_code == 403
    assert (
        f["clients"]["bob"]
        .get(f"/api/v1/attendance-device/faces/{fid}/reference")
        .status_code
        == 403
    )
    assert (
        f["clients"]["manager"]
        .get(f"/api/v1/attendance-device/faces/{fid}/reference")
        .status_code
        == 200
    )
    assert (
        post(
            f["clients"]["manager"], f"/attendance-device/faces/{fid}/approve", data
        ).status_code
        == 200
    )
    r = post(c, "/attendance-device/challenge", {"action": "in", "assignment_id": aid})
    assert r.status_code == 422
    options_in = options(f, aid)
    assert (
        post(
            c, "/attendance-device/face/start/" + options_in["challenge_id"]
        ).status_code
        == 200
    )
    assert (
        post(
            c, "/attendance-device/proof", proof(f, options_in, auth, clock)
        ).status_code
        == 201
    )
    assert calls[-1] == image
    assert (
        post(
            c, f"/attendance-device/faces/{fid}/revoke", {**data, "version": 2}
        ).status_code
        == 200
    )
    with SessionLocal() as db:
        assert db.get(m.AttendanceFace, fid).image_encrypted is None


def test_aws_adapter_checks_server_results_and_match(monkeypatch):
    monkeypatch.setenv("ATTENDANCE_AWS_REGION", "ap-southeast-1")
    monkeypatch.setenv(
        "ATTENDANCE_STREAM_ROLE_ARN", "arn:aws:iam::123456789012:role/test"
    )
    confidence = [99]
    matches = [99]

    class Provider:
        def create_face_liveness_session(self, **kwargs):
            assert kwargs["Settings"]["AuditImagesLimit"] == 0
            return {"SessionId": "provider-session"}

        def get_face_liveness_session_results(self, **kwargs):
            return {
                "Status": "SUCCEEDED",
                "Confidence": confidence[0],
                "ReferenceImage": {"Bytes": b"valid-image"},
            }

        def compare_faces(self, **kwargs):
            return {"FaceMatches": [{"Similarity": matches[0]}]}

        def assume_role(self, **kwargs):
            assert (
                json.loads(kwargs["Policy"])["Statement"][0]["Action"]
                == "rekognition:StartFaceLivenessSession"
            )
            return {
                "Credentials": {
                    "AccessKeyId": "fixture",
                    "SecretAccessKey": "fixture",
                    "SessionToken": "fixture",
                    "Expiration": m.now(),
                }
            }

    monkeypatch.setattr(provider, "client", lambda name: Provider())
    assert provider.start("nonce")["session_id"] == "provider-session"
    assert provider.result("provider-session", b"reference") == b"valid-image"
    confidence[0] = 80
    with pytest.raises(Exception) as exc:
        provider.result("provider-session", b"reference")
    assert exc.value.status_code == 422
    confidence[0] = 99
    matches[0] = 80
    with pytest.raises(Exception) as exc:
        provider.result("provider-session", b"reference")
    assert exc.value.status_code == 422


def test_challenge_bound_to_login_and_retention_erases_payload(fixture, monkeypatch):
    from fastapi.testclient import TestClient
    from backend.app.main import app
    from backend.app.attendance_device import purge_once
    from backend.app.mfa import cipher

    f = fixture
    aid, clock, auth = setup(f, monkeypatch)
    data = options(f, aid)
    with TestClient(app) as other:
        r = post(other, "/auth/login", {"login": "alice", "password": PASSWORD})
        assert r.status_code == 200, r.text
        other.headers["Authorization"] = "Bearer " + r.json()["access_token"]
        other.headers["Origin"] = "http://localhost:5173"
        assert (
            post(
                other, "/attendance-device/proof", proof(f, data, auth, clock)
            ).status_code
            == 404
        )
    with SessionLocal.begin() as db:
        row = m.AttendanceFace(
            user_id=f["users"][1],
            employee_id=f["employees"][0],
            branch_id=f["branch"],
            consent="attendance-policy-v1",
            image_encrypted=cipher().encrypt(b"fixture-only").decode(),
            expires_at=clock[0] + timedelta(hours=1),
        )
        db.add(row)
        db.flush()
        fid = row.id
    clock[0] += timedelta(days=2)
    assert purge_once() == 1
    with SessionLocal() as db:
        row = db.get(m.AttendanceFace, fid)
        assert (
            row.status == "expired" and row.image_encrypted is None and row.version == 2
        )
        assert db.get(m.AttendanceChallenge, data["challenge_id"]).nonce == b""
    assert (
        f["clients"]["manager"]
        .get(f"/api/v1/attendance-device/faces/{fid}/reference")
        .status_code
        == 410
    )


@pytest.mark.parametrize("platform", ["ios", "ios_shortcut"])
def test_company_wifi_required_on_in_and_out(fixture, monkeypatch, platform):
    f = fixture
    aid, clock, auth = setup(f, monkeypatch)
    with SessionLocal.begin() as db:
        branch = db.get(m.Branch, f["branch"])
        branch.wifi_ssid = "Company Staff"
        branch.wifi_bssid = "02:AA:BB:CC:DD:EE"
    c = f["clients"]["alice"]
    assert c.get("/api/v1/attendance-device/status").json()["wifi_required"] is True
    data = options(f, aid)
    body = proof(f, data, auth, clock)
    body.pop("wifi")
    with SessionLocal.begin() as db:
        db.get(m.Branch, f["branch"]).wifi_bssid = ""
    assert post(c, "/attendance-device/proof", body).status_code == 409
    with SessionLocal.begin() as db:
        db.get(m.Branch, f["branch"]).wifi_bssid = "02:AA:BB:CC:DD:EE"
    assert post(c, "/attendance-device/proof", body).status_code == 403
    body["wifi"] = {
        "ssid": "Other Network",
        "bssid": "02:AA:BB:CC:DD:EE",
        "platform": platform,
    }
    assert post(c, "/attendance-device/proof", body).status_code == 403
    body["wifi"]["ssid"] = "Company Staff"
    body["wifi"]["bssid"] = "02:AA:BB:CC:DD:EF"
    assert post(c, "/attendance-device/proof", body).status_code == 403
    body["wifi"]["bssid"] = "02:aa:bb:cc:dd:ee"
    outside = {**body, "location": {**body["location"], "latitude": -75.0}}
    assert post(c, "/attendance-device/proof", outside).status_code == 422
    result = post(c, "/attendance-device/proof", body)
    assert result.status_code == 201, result.text
    record = result.json()
    assert record["events"][0]["proof"]["wifi_platform"] == platform
    assert record["events"][0]["proof"]["wifi"] == "client_reported_match"
    assert post(c, "/attendance-device/proof", body).status_code == 409
    clock[0] += timedelta(hours=1)
    data = options(f, aid, "out", record["id"])
    body = proof(f, data, auth, clock)
    body.pop("wifi")
    assert post(c, "/attendance-device/proof", body).status_code == 403
    body["wifi"] = {
        "ssid": "Company Staff",
        "bssid": "02:AA:BB:CC:DD:EE",
        "platform": platform,
    }
    assert post(c, "/attendance-device/proof", body).status_code == 201
    with SessionLocal() as db:
        assert db.scalar(select(func.count()).select_from(m.ApprovedWork)) == 0


def test_managed_devices_employee_scope(fixture):
    f = fixture
    owner = f["clients"]["manager"]
    with SessionLocal() as db:
        targets = [db.get(m.Employee, key) for key in f["employees"][:2]]
        for index, target in enumerate(targets):
            db.add(
                m.AttendanceCredential(
                    id=f"scope-credential-{index}",
                    branch_id=target.branch_id,
                    user_id=target.user_id,
                    public_key=b"unused",
                    backed_up=False,
                    sign_count=0,
                    label=f"Device {index}",
                )
            )
        db.commit()
    first = owner.get(
        f"/api/v1/attendance-device/managed-devices?employee_id={f['employees'][0]}"
    )
    assert first.status_code == 200, first.text
    assert [item["label"] for item in first.json()["items"]] == ["Device 0"]
    assert first.json()["total"] == 1
    assert (
        owner.get(
            "/api/v1/attendance-device/managed-devices?employee_id=missing"
        ).status_code
        == 404
    )
    assert (
        f["clients"]["alice"]
        .get(
            f"/api/v1/attendance-device/managed-devices?employee_id={f['employees'][1]}"
        )
        .status_code
        == 403
    )
    assert (
        f["clients"]["eve"]
        .get(
            f"/api/v1/attendance-device/managed-devices?employee_id={f['employees'][0]}"
        )
        .status_code
        == 403
    )


def test_on_site_witness_bound_to_person_action_and_time(fixture, monkeypatch):
    f = fixture
    aid, clock, auth = setup(f, monkeypatch)
    c, owner = f["clients"]["alice"], f["clients"]["manager"]
    url = "/attendance-device/witness"
    endpoint = "/attendance-device/proof"

    def request(sid=None):
        r = post(c, "/attendance-device/challenge", {
            "action": "out" if sid else "in", "on_site": True,
            "session_id": sid, "assignment_id": None if sid else aid,
        })
        assert r.status_code == 200, r.text
        data = r.json()
        body = proof(f, data, auth, clock)
        del body["wifi"]
        return body, url + "/" + data["challenge_id"], {"code": data["presence_code"]}

    body, path, code = request()
    assert post(c, endpoint, body).status_code == 403
    assert post(c, path, code).status_code == 403
    pending = owner.get("/api/v1" + url).json()
    assert len(pending) == 1 and "presence_code" not in pending[0]
    assert post(owner, path, {"code": f"{(int(code['code'])+1)%100000000:08d}"}).status_code == 409
    with ThreadPoolExecutor(max_workers=2) as pool:
        results = list(pool.map(lambda _: post(owner, path, code), range(2)))
    assert sorted(r.status_code for r in results) == [200, 409]
    assert c.get("/api/v1/attendance-device/presence/" + body["challenge_id"]).json()["confirmed"]
    invalid = {**body, "location": {**body["location"], "latitude": 15}}
    assert post(c, endpoint, invalid).status_code >= 400
    with ThreadPoolExecutor(max_workers=2) as pool:
        results = list(pool.map(lambda _: post(c, endpoint, body), range(2)))
    assert sorted(r.status_code for r in results) == [201, 409], [r.text for r in results]
    sid = next(r.json()["id"] for r in results if r.status_code == 201)
    clock[0] += timedelta(hours=1)
    body, path, code = request(sid)
    assert post(c, endpoint, body).status_code == 403
    clock[0] += timedelta(minutes=3)
    assert post(owner, path, code).status_code == 409
    body, path, code = request(sid)
    assert post(owner, path, code).status_code == 200
    r = post(c, endpoint, body)
    assert r.status_code == 201 and r.json()["status"] == "pending", r.text
    with SessionLocal() as db:
        assert db.scalar(select(func.count()).select_from(m.ApprovedWork)) == 0
        events = db.scalars(select(m.AttendanceEvent).where(m.AttendanceEvent.session_id == sid)).all()
        assert len(events) == 2 and all(e.proof["presence"] == "owner_witnessed" for e in events)


def test_owner_display_profiles_without_kiosk_cookie(fixture, monkeypatch):
    from fastapi.testclient import TestClient
    from backend.app.main import app

    f = fixture
    configure(f)
    kiosk = f["clients"]["manager"]
    path = "/attendance-device/display"
    display = "/api/v1" + path
    preview = "/api/v1/attendance-device/owner-display"
    assert kiosk.get(preview).status_code == 409
    assert post(kiosk, path, {"enable": True, "password": PASSWORD}).status_code == 200
    with TestClient(app) as other:
        assert other.get(preview).status_code == 401
        login = other.post("/api/v1/auth/login", json={"login": "manager", "password": PASSWORD})
        other.headers["Authorization"] = "Bearer " + login.json()["access_token"]
        assert other.get(display).status_code == 403
        now = m.now()
        monkeypatch.setattr(m, "now", lambda: now)
        for offset in [0, 65]:
            monkeypatch.setattr(m, "now", lambda seconds=offset: now + timedelta(seconds=seconds))
            screen = other.get(preview)
            assert screen.status_code == 200
            assert screen.json() == kiosk.get(display).json()
            assert screen.json()["branch_id"] == f["branch"]
            assert "khub_clock_display" not in screen.headers.get("set-cookie", "")
        assert other.get(display).status_code == 403
        assert other.get(preview, headers={"X-Branch-ID": "wrong-branch"}).status_code == 403
        assert f["clients"]["alice"].get(preview).status_code == 403
        version = kiosk.get("/api/v1/attendance-device/policy").json()["display_until"]
        assert post(kiosk, path, {"enable": False, "version": version, "password": PASSWORD}).status_code == 200
        assert other.get(preview).status_code == 409
        assert kiosk.get(display).status_code == 403


def test_clock_display_pair_rotate_checkout_and_revoke(fixture, monkeypatch):
    f = fixture
    aid, clock, auth = setup(f, monkeypatch)
    staff = f["clients"]["alice"]
    owner = f["clients"]["manager"]
    path = "/attendance-device/display"
    url = "/api/v1" + path
    pair = {"password": PASSWORD, "enable": True}
    assert post(staff, path, pair).status_code == 403
    assert owner.get(url).status_code == 403
    r = post(owner, path, pair)
    assert r.status_code == 200, r.text
    assert "httponly" in r.headers["set-cookie"].lower()
    assert staff.get(url).status_code == 403
    assert staff.get("/api/v1/attendance-device/status").json()["display_active"]
    assert "code" not in staff.get("/api/v1/attendance-device/status").json()
    def current():
        r = owner.get(url)
        assert r.status_code == 200, r.text
        assert len(r.json()["code"]) == 4 and r.json()["code"].isdigit()
        assert r.json()["expires_at_ms"] % 60000 == 0
        assert 0 < r.json()["remaining_ms"] <= 60000
        assert r.json()["qr"].startswith("data:image/svg+xml;base64,")
        assert b"<svg" in base64.b64decode(r.json()["qr"].split(",")[1])
        return r.json()["code"]

    def attempt(code, sid=None):
        return post(staff, "/attendance-device/challenge", {
            "action":"out" if sid else "in", "assignment_id": None if sid else aid,
            "session_id":sid, "display_code":code,
        })

    code = current()
    assert len(code) == 4
    bad_code = f"{(int(code)+1)%10000:04d}"
    for _ in range(3):
        assert attempt(bad_code).status_code == 403
    assert attempt(code).status_code == 429
    clock[0] += timedelta(seconds=30)
    assert current() == code
    clock[0] += timedelta(seconds=30)
    assert attempt(code).status_code == 403
    r = attempt(current())
    assert r.status_code == 200, r.text
    data = r.json()
    clock[0] += timedelta(seconds=91)
    payload = proof(f, data, auth, clock)
    del payload["wifi"]
    endpoint = "/attendance-device/proof"
    assert post(staff, endpoint, payload).status_code == 409
    data = attempt(current()).json()
    payload = proof(f, data, auth, clock)
    del payload["wifi"]
    bad = {**payload, "location":{**payload["location"],"accuracy":999}}
    assert post(staff,endpoint,bad).status_code == 422
    with ThreadPoolExecutor(max_workers=2) as pool:
        rr = list(pool.map(lambda _: post(staff, endpoint, payload), range(2)))
    assert sorted(r.status_code for r in rr) == [201,409], [r.text for r in rr]
    sid = next(r.json()["id"] for r in rr if r.status_code == 201)
    planned = (clock[0] + timedelta(minutes=55)).replace(second=0, microsecond=0)
    changed = owner.put(
        "/api/v1/checkout-plans/" + sid,
        json={"end_at": planned.isoformat(), "version": 0, "reason": "Leave early"},
    )
    assert changed.status_code == 200, changed.text
    clock[0] += timedelta(hours=1)
    day = (clock[0] + timedelta(hours=7)).date()
    roster = f"/api/v1/attendance-device/roll-call?day={day}"
    assert staff.get(roster).status_code == 403
    assert any(row["status"] == "open" for row in owner.get(roster).json())
    data = attempt(current(),sid).json()
    payload = proof(f,data,auth,clock)
    del payload["wifi"]
    pair["version"] = owner.get("/api/v1/attendance-device/policy").json()["display_until"]
    assert post(owner,path,pair).status_code == 200
    assert post(staff,endpoint,payload).status_code == 409
    data = attempt(current(),sid).json()
    payload = proof(f,data,auth,clock)
    del payload["wifi"]
    result = post(staff,endpoint,payload)
    assert result.status_code == 201 and result.json()["status"] == "pending", result.text
    assert datetime.fromisoformat(result.json()["end_at"]) == clock[0] != planned
    assert any(row["status"] == "pending_review" for row in owner.get(roster).json())
    assert post(owner,path,{**pair,"enable":False}).status_code == 409
    pair["version"] = owner.get("/api/v1/attendance-device/policy").json()["display_until"]
    assert post(owner,path,{**pair,"enable":False}).status_code == 200
    assert owner.get(url).status_code == 403
    with SessionLocal() as db:
        events = db.scalars(select(m.AttendanceEvent).where(m.AttendanceEvent.session_id == sid)).all()
        assert len(events) == 2 and all(e.proof["presence"] == "branch_display" for e in events)
        assert db.scalar(select(func.count()).select_from(m.ApprovedWork)) == 0


def test_location_only_branch_without_passkeys(fixture, monkeypatch):
    f = fixture
    published = assign_all(f)
    aid = next(a["id"] for a in published["assignments"] if a["employee_id"] == f["employees"][0])
    with SessionLocal() as db:
        start = db.scalar(select(m.ActiveAssignment.start_at).where(m.ActiveAssignment.assignment_id == aid))
    clock = [start + timedelta(minutes=1)]
    monkeypatch.setattr(m, "now", lambda: clock[0])
    staff = f["clients"]["alice"]
    path = "/attendance-device/location"
    gps = dict(latitude=10.00085, longitude=106, accuracy=15, timestamp=clock[0].isoformat())
    data = dict(action="in", assignment_id=aid, version=1, location=gps)
    assert post(staff, path, data).status_code == 403
    configure(f, location_only=True)
    assert post(staff, path, dict(data, version=2)).status_code == 409
    for change in (dict(latitude=10.001), dict(accuracy=100), dict(timestamp=(start - timedelta(minutes=1)).isoformat())):
        assert post(staff, path, dict(data, location=dict(gps, **change))).status_code == 422
    with ThreadPoolExecutor(max_workers=2) as pool:
        responses = list(pool.map(lambda _: post(staff, path, data), range(2)))
    assert sorted(r.status_code for r in responses) == [201, 409], [r.text for r in responses]
    result = next(r.json() for r in responses if r.status_code == 201)
    assert result["events"][0]["proof"]["presence"] == "location_only"
    assert "latitude" not in result["events"][0]["proof"]
    clock[0] += timedelta(minutes=45)
    gps["timestamp"] = clock[0].isoformat()
    checkout = dict(action="out", session_id=result["id"], version=1, location=gps)
    assert post(staff, path, dict(checkout, location=dict(gps, longitude=107))).status_code == 422
    r = post(staff, path, checkout)
    assert r.status_code == 201 and r.json()["status"] == "pending", r.text
    assert post(staff, path, checkout).status_code == 409


def test_shift_monitoring(fixture, monkeypatch):
    f = fixture
    published = assign_all(f)
    aid = next(
        a["id"]
        for a in published["assignments"]
        if a["employee_id"] == f["employees"][0]
    )
    with SessionLocal() as db:
        a = db.scalar(
            select(m.ActiveAssignment).where(m.ActiveAssignment.assignment_id == aid)
        )
        start, end = a.start_at, a.end_at
        owner_id = db.get(m.BranchOwnership, f["branch"]).user_id
    clock = [start + timedelta(minutes=1)]
    monkeypatch.setattr(m, "now", lambda: clock[0])
    configure(f, location_only=True, monitor=True)
    c = f["clients"]["alice"]

    def gps(lat=10.0, accuracy=5):
        return dict(
            latitude=lat,
            longitude=106,
            accuracy=accuracy,
            timestamp=clock[0].isoformat(),
        )

    path = "/attendance-device/shift-presence"
    check = "/attendance-device/location"
    payload = dict(action="in", assignment_id=aid, version=1, location=gps())
    assert post(c, check, payload).status_code == 422
    r = post(c, check, dict(payload, acknowledge_presence=True))
    assert r.status_code == 201, r.text
    sid = r.json()["id"]

    def sample(location, client=c):
        return post(client, path, dict(session_id=sid, location=location))

    def advance(seconds):
        clock[0] += timedelta(seconds=seconds)

    def alerts():
        with SessionLocal() as db:
            return db.scalar(
                select(func.count())
                .select_from(m.Notification)
                .where(
                    m.Notification.user_id == owner_id,
                    m.Notification.event_key.like(f"presence:owner:{sid}:%"),
                )
            )

    assert c.get("/api/v1" + path).json()["state"] == "inside"
    ticket_path = "/attendance-device/ios-ticket"
    native = "/api/v1/attendance-device/ios-presence"
    assert post(c,ticket_path,{"session_id":"wrong"}).status_code == 409
    auth = post(c,ticket_path,{"session_id":sid})
    assert auth.status_code == 200, auth.text
    headers = {"Authorization":"Bearer " + auth.json()["ticket"]}
    assert c.get("/api/v1/me",headers=headers).status_code == 401
    assert c.post(native,json={"session_id":sid}).status_code == 401
    assert c.post(native,headers=headers,json={"session_id":"wrong"}).status_code == 403
    assert c.post(native,headers=headers,json={"session_id":sid}).json()["state"] == "inside"
    assert c.post(native,headers=headers,json={"session_id":sid,"location":gps()}).status_code == 200
    assert sample(gps(), f["clients"]["manager"]).status_code in (403, 404, 409)
    advance(10)
    assert sample(gps(10.002)).json()["state"] == "outside"
    advance(121)
    assert c.get("/api/v1" + path).json()["state"] == "lost"
    assert not sample(gps(10.002)).json()["alerted"]
    advance(40)
    assert sample(gps(10.002, 100)).json()["state"] == "lost"
    advance(10)
    assert not sample(gps(10.002)).json()["alerted"]
    advance(59)
    assert not sample(gps(10.002)).json()["alerted"]
    assert alerts() == 0
    advance(6)
    with ThreadPoolExecutor(max_workers=2) as pool:
        results = list(pool.map(lambda _: sample(gps(10.002)), range(2)))
    assert all(r.json()["alerted"] for r in results)
    assert alerts() == 1
    day = (start + timedelta(hours=7)).date()
    roster = (
        f["clients"]["manager"]
        .get(f"/api/v1/attendance-device/roll-call?day={day}")
        .json()
    )
    assert any(row["presence"] and row["presence"]["alerted"] for row in roster)
    assert "login" not in str(roster)
    advance(10)
    assert sample(gps()).json()["returned_at"]
    with SessionLocal.begin() as db:
        uid = db.get(m.AttendanceSession, sid).user_id
        local = clock[0] + timedelta(hours=7)
        db.add(
            m.StaffServiceRequest(
                branch_id=f["branch"],
                user_id=uid,
                kind="leave_workplace",
                status="approved",
                details={
                    "day": local.date().isoformat(),
                    "start_time": "00:00",
                    "end_time": "23:59",
                },
                reason="approved test",
                client_key="presence",
            )
        )
    advance(10)
    assert sample(gps(10.002)).json()["state"] == "excused"
    assert alerts() == 1
    assert (
        post(c, path, dict(session_id="wrong-session", location=gps())).status_code
        == 409
    )
    clock[0] = end
    assert sample(gps()).status_code == 409
    assert c.post(native,headers=headers,json={"session_id":sid}).status_code == 409
    assert c.get("/api/v1" + path).json() is None


def test_counter_without_passkey(fixture, monkeypatch):
    f = fixture
    aid, clock, _ = setup(f, monkeypatch, with_passkey=False)
    staff, owner = f["clients"]["alice"], f["clients"]["manager"]
    path = "/attendance-device/display"
    assert post(owner, path, {"password": PASSWORD, "enable": True}).status_code == 200
    endpoint = "/attendance-device/challenge"
    assert post(staff, endpoint, {"action": "in", "assignment_id": aid}).status_code == 409

    def counter(sid=None):
        code = owner.get("/api/v1" + path).json()["code"]
        r = post(staff, endpoint, {
            "action": "out" if sid else "in", "assignment_id": None if sid else aid,
            "session_id": sid, "display_code": code,
        })
        assert r.status_code == 200, r.text
        return {
            "challenge_id": r.json()["challenge_id"],
            "location": {"latitude": 10.0, "longitude": 106.0, "accuracy": 5,
                         "timestamp": clock[0].isoformat()},
        }

    live = "/api/v1/attendance-device/open-shifts"
    assert staff.get(live).status_code == 403
    assert owner.get(live).json() == []
    payload = counter()
    url = "/attendance-device/proof"
    for invalid, reason in [
        ({"timestamp": (clock[0] - timedelta(seconds=61)).isoformat()}, "ngày giờ tự động"),
        ({"timestamp": (clock[0] + timedelta(seconds=6)).isoformat()}, "ngày giờ tự động"),
        ({"accuracy": 31}, "Sai số vị trí"),
        ({"latitude": 11.0}, "bán kính"),
    ]:
        rejected = post(staff, url, {**payload, "location": {**payload["location"], **invalid}})
        assert rejected.status_code == 422 and reason in rejected.json()["message"]
    with ThreadPoolExecutor(max_workers=2) as pool:
        results = list(pool.map(lambda _: post(staff, url, payload), range(2)))
    assert sorted(r.status_code for r in results) == [201, 409], [r.text for r in results]
    sid = next(r.json()["id"] for r in results if r.status_code == 201)
    status = staff.get("/api/v1/attendance-device/status").json()
    assert status["open_session"]["id"] == sid
    with SessionLocal() as db:
        assignment = db.get(m.Assignment, aid)
        assert status["open_shift_id"] == assignment.shift_id
        expected = {"shift_id": assignment.shift_id, "employee_id": assignment.employee_id}
    assert owner.get(live).json() == [expected]
    # A checkout may outlive the published shift and the code copied at the kiosk.
    with SessionLocal() as db:
        end = db.scalar(select(m.ActiveAssignment.end_at).where(
            m.ActiveAssignment.assignment_id == aid
        ))
    clock[0] = end + timedelta(minutes=10)
    stale = owner.get("/api/v1" + path).json()["code"]
    clock[0] += timedelta(minutes=1)
    fresh = owner.get("/api/v1" + path).json()["code"]
    if stale == fresh:  # two consecutive four-digit values can coincide
        stale = f"{(int(fresh) + 1) % 10000:04d}"
    rejected = post(staff, endpoint, {"action": "out", "session_id": sid, "display_code": stale})
    assert rejected.status_code == 403
    assert staff.get("/api/v1/attendance-device/status").json()["open_session"]["id"] == sid
    r = post(staff, url, counter(sid))
    assert owner.get(live).json() == []
    device = staff.get("/api/v1/attendance-device/status").json()
    assert device["open_shift_id"] is None
    assert device["wifi_name"] == "Company Staff"
    assert device["wifi_bssid"] == "02:AA:BB:CC:DD:EE"
    assert owner.get("/api/v1/attendance-device/status").status_code == 403
    assert r.status_code == 201 and r.json()["status"] == "pending", r.text
    with SessionLocal() as db:
        events = db.scalars(select(m.AttendanceEvent).where(m.AttendanceEvent.session_id == sid)).all()
        assert len(events) == 2
        assert all(e.credential_id is None and e.proof["user_verified"] is False
                   and e.proof["presence"] == "branch_display" for e in events)
        assert db.scalar(select(func.count()).select_from(m.ApprovedWork)) == 0


def test_wifi_still_requires_passkey(fixture, monkeypatch):
    aid, clock, auth = setup(fixture, monkeypatch)
    payload = proof(fixture, options(fixture, aid), auth, clock)
    del payload["credential"]
    assert post(fixture["clients"]["alice"], "/attendance-device/proof", payload).status_code == 403
