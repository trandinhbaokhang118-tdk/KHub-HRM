"""Authenticate once, then resolve a branch-local principal for each request."""

from fastapi import HTTPException
from sqlalchemy import select
from . import models as m


def linked(db, user):
    return bool(
        user.account_id
        or db.scalar(select(m.User.id).where(m.User.account_id == user.id).limit(1))
    )


def profiles(db, account):
    return [
        account,
        *db.scalars(
            select(m.User).where(m.User.account_id == account.id).order_by(m.User.id)
        ),
    ]


def workplaces(db, account):
    from .authorization import resolve_access

    people = [u for u in profiles(db, account) if u.active and u.role != "admin"]
    result = {}
    for u in people:
        if u.role == "employee":
            employee = db.scalar(select(m.Employee).where(m.Employee.user_id == u.id))
            if not employee or not employee.active:
                continue
            result[employee.branch_id] = u
        else:
            for bid in db.scalars(
                select(m.BranchOwnership.branch_id).where(
                    m.BranchOwnership.user_id == u.id
                )
            ):
                result[bid] = u
    for u in people:
        if u.role != "employee":
            continue
        for grant in (m.BranchManagement, m.BranchAccessGrant):
            for bid in db.scalars(
                select(grant.branch_id).where(
                    grant.user_id == u.id, grant.active.is_(True)
                )
            ):
                if bid not in result and resolve_access(db, u, bid)[0]:
                    result[bid] = u
    return result


def select_profile(db, account, selected):
    if not linked(db, account):
        if not selected and account.role == "owner" and db.get(m.Branch, account.branch_id).deleted_at:
            selected = db.scalar(
                select(m.Branch.id)
                .join(m.BranchOwnership, m.BranchOwnership.branch_id == m.Branch.id)
                .where(m.BranchOwnership.user_id == account.id, m.Branch.active.is_(True))
                .order_by(m.Branch.name, m.Branch.id)
                .limit(1)
            )
        return account, selected or account.branch_id
    bid = selected or account.branch_id
    # Resolve the common path without enumerating grants at every other workplace.
    direct = (
        account
        if bid == account.branch_id
        else db.scalar(
            select(m.User).where(
                m.User.account_id == account.id, m.User.branch_id == bid
            )
        )
    )
    if direct and direct.active and (selected or db.get(m.Branch, bid).active):
        if direct.role == "owner" or db.scalar(
            select(m.Employee.id).where(
                m.Employee.user_id == direct.id,
                m.Employee.branch_id == bid,
                m.Employee.active.is_(True),
            )
        ):
            return direct, bid
    choices = workplaces(db, account)
    if not selected and (bid not in choices or not db.get(m.Branch, bid).active):
        bid = next((k for k in choices if db.get(m.Branch, k).active), bid)
    if bid not in choices:
        raise HTTPException(403, "Không có quyền vào nơi làm việc này.")
    return choices[bid], bid


def lock_identity(db, user):
    from .security import require_live_session

    account = db.scalar(
        select(m.User)
        .where(m.User.id == (user.account_id or user.id))
        .with_for_update()
        .execution_options(populate_existing=True)
    )
    if (
        not account
        or not account.active
        or account.role == "admin"
        or account.account_id
    ):
        raise HTTPException(403, "Tài khoản không thể thêm nơi làm việc.")
    require_live_session(db, user)
    return account


def add_profile(db, account, branch_id, role, name):
    # Not a second login. The reserved identifier cannot be used with /auth/login.
    profile = m.User(
        account_id=account.id,
        branch_id=branch_id,
        role=role,
        login="work:" + m.uid(),
        password_hash="!",
        name=name,
    )
    db.add(profile)
    db.flush()
    return profile


def check_new_branch(db, account, branch_id):
    if not account.active or account.role == "admin" or account.account_id:
        raise HTTPException(409, "Tài khoản không thể gia nhập chi nhánh này.")
    exists = db.scalar(
        select(m.User.id).where(
            (m.User.id == account.id) | (m.User.account_id == account.id),
            m.User.branch_id == branch_id,
        )
    )
    if exists or branch_id in workplaces(db, account):
        raise HTTPException(
            409, "Tài khoản đã thuộc chi nhánh này. Vui lòng đăng nhập."
        )


def set_employment_active(db, employee):
    if not employee.user_id:
        return
    account = db.scalar(
        select(m.User)
        .where(m.User.id == employee.user_id)
        .with_for_update()
        .execution_options(populate_existing=True)
    )
    if account.role != "employee":
        raise HTTPException(403, "Không thay đổi tài khoản đặc quyền.")
    if account.account_id or not linked(db, account):
        account.active = employee.active
    return account
