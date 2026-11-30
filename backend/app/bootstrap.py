"""Create the first real branch and manager; never seed operational/demo data."""

import os
import sys
from getpass import getpass
from sqlalchemy import select
from .db import SessionLocal
from . import models as m
from .security import hasher


def main():
    sys.stdout.reconfigure(encoding="utf-8")
    name = os.environ.get("BOOTSTRAP_BRANCH") or input("Tên cơ sở: ").strip()
    login = (
        (os.environ.get("BOOTSTRAP_LOGIN") or input("Tài khoản quản lý: "))
        .strip()
        .lower()
    )
    manager_name = os.environ.get("BOOTSTRAP_NAME") or input("Tên quản lý: ").strip()
    password = os.environ.get("BOOTSTRAP_PASSWORD") or getpass(
        "Mật khẩu (>=12 ký tự): "
    )
    if not all((name, login, manager_name)) or not 12 <= len(password) <= 128:
        raise SystemExit("Thiếu thông tin hoặc mật khẩu không hợp lệ.")
    with SessionLocal.begin() as db:
        # Transaction-level lock also protects two concurrent bootstrap processes.
        from sqlalchemy import text

        db.execute(text("SELECT pg_advisory_xact_lock(684721001)"))
        if db.scalar(select(m.Branch.id)):
            raise SystemExit("Database đã có cơ sở; bootstrap không thay đổi dữ liệu.")
        branch = m.Branch(name=name, demo=False)
        db.add(branch)
        db.flush()
        owner = m.User(
            branch_id=branch.id,
            login=login,
            name=manager_name,
            password_hash=hasher.hash(password),
            role="owner",
        )
        db.add(owner)
        db.flush()
        db.add(m.BranchOwnership(branch_id=branch.id, user_id=owner.id))
        org = m.Organization(owner_id=owner.id, name=name)
        db.add(org)
        db.flush()
        branch.organization_id = org.id
    print("Đã tạo cơ sở và quản lý. Không tạo nhân viên hoặc lịch mẫu.")


if __name__ == "__main__":
    main()
