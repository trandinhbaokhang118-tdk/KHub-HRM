"""Explicit demo fixture. Never executed automatically on production startup."""

import os
from datetime import datetime, timedelta, time
from sqlalchemy import select
from .db import SessionLocal
from . import models as m
from .security import hasher
from .domain import TZ


def seed():
    password = os.environ.get("DEMO_PASSWORD", "")
    if len(password) < 12:
        raise RuntimeError("Cần DEMO_PASSWORD ít nhất 12 ký tự để seed demo.")
    with SessionLocal.begin() as db:
        if db.scalar(select(m.Branch)):
            print("Seed skipped: database already contains a branch.")
            return
        branch = m.Branch(name="Mộc Coffee · Quận 7", demo=True)
        db.add(branch)
        db.flush()
        manager = m.User(
            branch_id=branch.id,
            login="manager@khub.local",
            password_hash=hasher.hash(password),
            role="owner",
            name="Bảo Khang",
        )
        db.add(manager)
        db.flush()
        db.add(m.BranchOwnership(branch_id=branch.id, user_id=manager.id))
        org = m.Organization(owner_id=manager.id, name="Mộc Coffee")
        db.add(org)
        db.flush()
        branch.organization_id = org.id
        skills = [
            m.Skill(branch_id=branch.id, name=n)
            for n in ["Pha chế", "Phục vụ", "Thu ngân", "An toàn thực phẩm"]
        ]
        db.add_all(skills)
        db.flush()
        today = datetime.now(TZ).date()
        next_monday = today + timedelta(days=(7 - today.weekday()) % 7 or 7)
        start = datetime.combine(next_monday, time(), TZ)
        period = m.Period(
            branch_id=branch.id,
            start_at=start,
            end_at=start + timedelta(days=7),
            deadline=start - timedelta(hours=12),
        )
        db.add(period)
        db.flush()
        names = [
            "Nguyễn Minh Anh",
            "Trần Hoàng Nam",
            "Lê Thảo Linh",
            "Phạm Gia Huy",
            "Võ Ngọc Mai",
            "Đặng Tuấn Kiệt",
            "Bùi Thanh Hà",
            "Đỗ Đức Minh",
            "Hoàng Bảo Ngân",
            "Lý Khánh An",
            "Vũ Hải Đăng",
            "Ngô Diệu Chi",
        ]
        for i, name in enumerate(names):
            user = m.User(
                branch_id=branch.id,
                login=f"nv{i + 1:02d}@khub.local",
                password_hash=hasher.hash(password),
                role="employee",
                name=name,
            )
            db.add(user)
            db.flush()
            emp = m.Employee(
                branch_id=branch.id,
                user_id=user.id,
                code=f"NV{i + 1:03d}",
                name=name,
                position=["Barista", "Phục vụ", "Thu ngân"][i % 3],
                weekly_minutes=2400,
                target_minutes=1440,
            )
            db.add(emp)
            db.flush()
            db.add(
                m.EmployeeSkill(employee_id=emp.id, skill_id=skills[i % 3].id, level=2)
            )
            db.add(m.EmployeeSkill(employee_id=emp.id, skill_id=skills[3].id, level=2))
            for d in range(7):
                db.add(
                    m.Availability(
                        employee_id=emp.id,
                        period_id=period.id,
                        start_at=start + timedelta(days=d, hours=7),
                        end_at=start + timedelta(days=d, hours=23),
                    )
                )
        for d in range(7):
            for label, hour in [("Sáng", 7), ("Chiều", 12), ("Tối", 17)]:
                shift = m.Shift(
                    period_id=period.id,
                    label=f"Ca {label.lower()}",
                    start_at=start + timedelta(days=d, hours=hour),
                    end_at=start + timedelta(days=d, hours=hour + 4),
                )
                db.add(shift)
                db.flush()
                for skill in skills[:3]:
                    db.add(
                        m.Requirement(
                            shift_id=shift.id,
                            label=skill.name,
                            headcount=1,
                            skills={skill.id: 1, skills[3].id: 1},
                        )
                    )
        db.add(
            m.Schedule(period_id=period.id, revision=1, input_revision=branch.revision)
        )
    print(
        "Created demo branch, 12 employee accounts and 21 shifts. Password comes from DEMO_PASSWORD."
    )


if __name__ == "__main__":
    seed()
