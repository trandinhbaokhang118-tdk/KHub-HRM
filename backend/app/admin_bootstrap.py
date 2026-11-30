"""Explicit platform account provisioning by the database operator."""

import os
import sys
from getpass import getpass
from sqlalchemy import select, text
from .db import SessionLocal
from . import models as m
from .security import hasher


def main():
    sys.stdout.reconfigure(encoding="utf-8")
    login = (
        (os.getenv("PLATFORM_ADMIN_LOGIN") or input("Tài khoản admin: "))
        .strip()
        .lower()
    )
    name = (os.getenv("PLATFORM_ADMIN_NAME") or input("Tên admin: ")).strip()
    password = os.getenv("PLATFORM_ADMIN_PASSWORD") or getpass(
        "Mật khẩu admin >=12 ký tự: "
    )
    if not login or not name or not 12 <= len(password) <= 128:
        raise SystemExit("Thông tin không hợp lệ.")
    with SessionLocal.begin() as db:
        db.execute(text("SELECT pg_advisory_xact_lock(684721002)"))
        if db.scalar(select(m.User.id).where(m.User.role == "admin")):
            raise SystemExit(
                "Admin đã tồn tại; không tự thêm hoặc nâng quyền tài khoản."
            )
        if db.scalar(select(m.User.id).where(m.User.login == login)):
            raise SystemExit("Login đã dùng; không thay quyền tài khoản hiện hữu.")
        branch = db.scalar(select(m.Branch).order_by(m.Branch.id))
        if not branch:
            branch = m.Branch(name="Nền tảng quản trị")
            db.add(branch)
            db.flush()
        account = m.User(
            branch_id=branch.id,
            login=login,
            name=name,
            password_hash=hasher.hash(password),
            role="admin",
        )
        db.add(account)
        db.flush()
        db.add(
            m.Audit(
                branch_id=branch.id,
                actor_id=account.id,
                action="admin.bootstrap",
                resource_id=account.id,
            )
        )
    print("Đã cấp admin nền tảng; không thay owner hoặc dữ liệu nghiệp vụ.")


if __name__ == "__main__":
    main()
