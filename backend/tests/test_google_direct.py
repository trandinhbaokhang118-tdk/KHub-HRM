from datetime import timedelta
from concurrent.futures import ThreadPoolExecutor
from sqlalchemy import select, func
from backend.app import models as m
from backend.app.db import SessionLocal
from backend.app.google_signin import resolve_user


def claims(email="fresh@example.test", sub="fresh-sub"):
    return {"email": email, "sub": sub, "email_verified": True}


def test_new_owner_race_and_existing_employee(fixture):
    def run(_):
        with SessionLocal.begin() as db:
            user = resolve_user(db, claims())
            return user.id

    with ThreadPoolExecutor(max_workers=2) as pool:
        ids = list(pool.map(run, [1, 2]))
    assert ids[0] == ids[1]
    with SessionLocal.begin() as db:
        owner = db.get(m.User, ids[0])
        assert (
            owner.role == "owner"
            and db.get(m.Branch, owner.branch_id).onboarding_pending
        )
        empuser = db.get(m.User, fixture["users"][1])
        empuser.login = "employee@example.test"
        db.flush()
        user = resolve_user(db, claims("EMPLOYEE@example.test", "emp-sub"))
        assert user.id == empuser.id and user.role == "employee"
        assert (
            resolve_user(db, claims("employee@example.test", "different-sub")) is None
        )
        user.active = False
    with SessionLocal.begin() as db:
        assert resolve_user(db, claims("employee@example.test", "third-sub")) is None
        assert (
            resolve_user(
                db, {**claims("unverified@example.test"), "email_verified": False}
            )
            is None
        )


def invite(db, fixture, email, expired=False):
    employee = m.Employee(
        branch_id=fixture["branch"], code=email, name="Invited employee"
    )
    db.add(employee)
    db.flush()
    invitation = m.AccountInvitation(
        branch_id=employee.branch_id,
        employee_id=employee.id,
        issued_by=fixture["users"][0],
        token_hash=__import__("hashlib").sha256(email.encode()).hexdigest(),
        expires_at=m.now() + timedelta(days=-1 if expired else 1),
    )
    db.add(invitation)
    db.flush()
    db.add(
        m.EmployeeEmail(
            branch_id=employee.branch_id,
            employee_id=employee.id,
            invitation_id=invitation.id,
            recipient=email,
            status="sent",
        )
    )
    db.flush()
    return employee, invitation


def test_invitation_accept_and_stale_does_not_create_owner(fixture):
    with SessionLocal.begin() as db:
        employee, invitation = invite(db, fixture, "invited@example.test")
        user = resolve_user(db, claims("invited@example.test", "invited-sub"))
        assert user.role == "employee" and user.branch_id == fixture["branch"]
        assert employee.user_id == user.id and invitation.consumed_at
        invite(db, fixture, "expired@example.test", expired=True)
        assert resolve_user(db, claims("expired@example.test", "expired-sub")) is None
        assert (
            db.scalar(
                select(func.count()).select_from(m.User).where(m.User.role == "owner")
            )
            == 1
        )


def test_revoked_ambiguous_and_admin_email_blocked(fixture):
    with SessionLocal.begin() as db:
        _, revoked = invite(db, fixture, "revoked@example.test")
        revoked.revoked = True
        db.flush()
        assert resolve_user(db, claims("revoked@example.test", "revoked-sub")) is None
        _, first = invite(db, fixture, "multi@example.test")
        _, second = invite(db, fixture, "multi-other@example.test")
        delivery = db.scalar(
            select(m.EmployeeEmail).where(m.EmployeeEmail.invitation_id == second.id)
        )
        delivery.recipient = "multi@example.test"
        db.flush()
        assert resolve_user(db, claims("multi@example.test", "multi-sub")) is None
        owner = db.get(m.User, fixture["users"][0])
        owner.login = "admin@example.test"
        owner.role = "admin"
        db.flush()
        assert resolve_user(db, claims("admin@example.test", "admin-sub")) is None


def test_changed_employee_email_cannot_claim_original_invitation(fixture):
    with SessionLocal.begin() as db:
        emp, invitation = invite(db, fixture, "original@example.test")
        invitation.recipient = "original@example.test"
        emp.profile_data = {"email": "changed@example.test"}
        db.flush()
        assert resolve_user(db, claims("original@example.test")) is None
        assert invitation.consumed_at is None and emp.user_id is None
