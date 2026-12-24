"""Resolve a verified Google email under the direct sign-in policy."""

import secrets
from sqlalchemy import select, func
from . import models as m, services as svc
from .security import hash_password
from .owner_email_verification import lock_email
from .authorization import permits_employee


class CompanyChoiceRequired(Exception):
    pass


def resolve_user(db, claims, *, allow_owner_creation=True):
    email = claims["email"].strip().lower()
    if claims.get("email_verified") is not True or len(email) > 120:
        return None
    lock_email(db, email)
    identity = db.get(m.GoogleIdentity, claims["sub"])
    if identity:
        return db.get(m.User, identity.user_id)
    user = db.scalar(
        select(m.User).where(func.lower(m.User.login) == email).with_for_update()
    )
    if user:
        # Platform administrators retain their separately provisioned identity flow.
        if not user.active or user.role == "admin":
            return None
        current = db.scalar(
            select(m.GoogleIdentity).where(m.GoogleIdentity.user_id == user.id)
        )
        if current:
            return None
    else:
        # Match the actual invitation recipient, not a caller-supplied branch or role.
        invitations = list(
            db.scalars(
                select(m.AccountInvitation)
                .join(
                    m.EmployeeEmail,
                    m.EmployeeEmail.invitation_id == m.AccountInvitation.id,
                )
                .where(
                    func.lower(m.EmployeeEmail.recipient) == email,
                    m.AccountInvitation.revoked.is_(False),
                    m.AccountInvitation.consumed_at.is_(None),
                    m.AccountInvitation.expires_at > m.now(),
                )
            )
        )
        if len(invitations) > 1:
            return None
        if invitations:
            invite = invitations[0]
            branch = db.scalar(
                select(m.Branch)
                .where(m.Branch.id == invite.branch_id)
                .with_for_update()
            )
            db.refresh(invite, with_for_update=True)
            emp = db.scalar(
                select(m.Employee)
                .where(m.Employee.id == invite.employee_id)
                .with_for_update()
            )
            issuer = db.get(m.User, invite.issued_by)
            if (
                not branch
                or not branch.active
                or invite.revoked
                or invite.consumed_at
                or invite.expires_at <= m.now()
                or not emp
                or not emp.active
                or emp.user_id
                or (invite.recipient is not None and (
                    invite.recipient != email
                    or ((emp.profile_data or {}).get("email") or "").strip().lower() != email
                ))
                or emp.branch_id != invite.branch_id
                or not issuer
                or not issuer.active
                or not permits_employee(
                    db, issuer, invite.branch_id, "employees.invite", emp
                )
            ):
                return None
            user = m.User(
                branch_id=branch.id,
                login=email,
                password_hash=hash_password(secrets.token_urlsafe(48)),
                role="employee",
                name=emp.name,
            )
            db.add(user)
            db.flush()
            emp.user_id = user.id
            emp.version += 1
            invite.consumed_at = m.now()
            svc.audit(db, user, "auth.google.invitation.accept", emp.id)
        else:
            # A stale or revoked invitation must not accidentally create an owner.
            if db.scalar(
                select(m.EmployeeEmail.id).where(
                    func.lower(m.EmployeeEmail.recipient) == email
                )
            ):
                return None
            from .api import provision_owner

            if not allow_owner_creation:
                raise CompanyChoiceRequired
            user = provision_owner(db, email, hash_password(secrets.token_urlsafe(48)))
    db.add(m.GoogleIdentity(subject=claims["sub"], user_id=user.id, email=email))
    db.flush()
    svc.audit(db, user, "google.email.signin", user.id)
    return user
