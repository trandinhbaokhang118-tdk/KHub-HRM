"""Populate the existing KHub recording branch. Run in the API container.

Pass --apply to commit. The default executes all writes and checks, then rolls back.
"""

import argparse
from copy import deepcopy
from datetime import datetime, time, timedelta
from itertools import combinations
from zoneinfo import ZoneInfo

from sqlalchemy import select

from backend.app import api, attendance, employee_mobile, hr_reports, incidents
from backend.app import internal_posts, leave, schemas
from backend.app import models as m
from backend.app import (
    owner_settings,
    payroll,
    payroll_finance,
    payroll_policy,
    profiles,
)
from backend.app import registration_settings, services, staff_tasks
from backend.app.db import SessionLocal
from backend.app.domain import covered, validate
from backend.app.optimizer import solve

TZ = ZoneInfo("Asia/Ho_Chi_Minh")
TAG = "Dữ liệu trình diễn KHub Coffee"
KINDS = (
    "personnel",
    "hourly",
    "attendance",
    "devices",
    "punctuality",
    "salary",
    "fund",
    "raises",
    "tasks",
    "staffing",
)


def week_schedule(db, branch, owner, monday, publish):
    start = datetime.combine(monday, time(), TZ)
    period = db.scalars(
        select(m.Period).filter_by(branch_id=branch.id, start_at=start)
    ).one()
    if published := db.scalar(
        select(m.Schedule).filter_by(period_id=period.id, state="published")
    ):
        return period, published
    draft = db.scalars(
        select(m.Schedule).filter_by(period_id=period.id, state="draft")
    ).one()
    snap = services.snapshot(db, period, branch, draft)
    if not snap["shifts"]:
        raise RuntimeError("Demo week has no shift requirements")
    existing = services.schedule_assignments(db, draft)
    if not existing:
        roster = db.scalars(
            select(m.Employee).where(
                m.Employee.branch_id == branch.id,
                m.Employee.active.is_(True),
                m.Employee.code.in_([f"KH{i:03}" for i in range(1, 18)]),
            )
        ).all()
        inputs = {e["id"]: e for e in snap["employees"]}
        shifts = {s["id"]: s for s in snap["shifts"]}
        for employee in roster:
            candidate = inputs[employee.id]
            for shift in shifts.values():
                candidate["availability"].append(
                    {
                        "start_at": shift["start_at"],
                        "end_at": shift["end_at"],
                    }
                )
                if employee.user_id:
                    candidate["preferences"].append(shift["id"])
        proposal = solve(snap)
        if publish:
            linked = {e.id for e in roster if e.user_id}
            linked_snapshot = {
                **snap,
                "employees": [e for e in snap["employees"] if e["id"] in linked],
            }
            preferred = solve(linked_snapshot)
            if preferred["assignments"] and not preferred["validation"]["shortage"]:
                proposal = preferred
        if not proposal["assignments"] or proposal["validation"]["shortage"]:
            raise RuntimeError("Demo roster cannot satisfy all shift requirements")
        for item in proposal["assignments"]:
            eid, sid = item["employee_id"], item["shift_id"]
            shift = shifts[sid]
            interval = {
                "start_at": datetime.fromisoformat(shift["start_at"]),
                "end_at": datetime.fromisoformat(shift["end_at"]),
            }
            if not db.scalar(
                select(m.Availability.id).filter_by(
                    employee_id=eid,
                    period_id=period.id,
                    **interval,
                )
            ):
                db.add(m.Availability(employee_id=eid, period_id=period.id, **interval))
            if not db.get(m.Registration, (eid, sid)):
                db.add(m.Registration(employee_id=eid, shift_id=sid))
            # Keep the upcoming week open for a live optimization demonstration.
            if publish:
                db.add(
                    m.Assignment(
                        schedule_id=draft.id,
                        employee_id=eid,
                        shift_id=sid,
                        requirement_id=item["requirement_id"],
                        locked=False,
                    )
                )
        db.flush()
        branch.revision += 1
        draft.input_revision = branch.revision
        services.audit(db, owner, "demo.sidebar.registration", period.id)
    if publish:
        services.demand_valid(services.check_rules(db, draft, branch, full=True))
        if not db.get(m.RegistrationReview, period.id):
            registration_settings.review(period.id, user=owner, db=db)
        services.publish(db, draft, branch, owner)
    return period, draft


def seed(db):
    branch = db.scalars(
        select(m.Branch)
        .filter_by(
            demo=True,
            active=True,
            name="KHub Coffee · Nguyễn Huệ",
        )
        .with_for_update()
    ).one()
    owner = db.get(m.User, db.get(m.BranchOwnership, branch.id).user_id)
    if not owner.active or owner.role != "owner" or owner.branch_id != branch.id:
        raise RuntimeError("The demo branch does not have its expected owner")
    employees = {
        e.code: e
        for e in db.scalars(
            select(m.Employee).filter_by(branch_id=branch.id, active=True)
        )
    }

    def employee_user(code):
        user = db.get(m.User, employees[code].user_id)
        if not user.active or user.role != "employee" or user.branch_id != branch.id:
            raise RuntimeError(f"Invalid demo employee account: {code}")
        return user

    now = m.now().astimezone(TZ)
    monday = now.date() - timedelta(days=now.weekday())
    month = now.strftime("%Y-%m")
    previous = (now.date().replace(day=1) - timedelta(days=1)).strftime("%Y-%m")
    period, published = week_schedule(db, branch, owner, monday, True)
    next_period, _ = week_schedule(db, branch, owner, monday + timedelta(days=7), False)

    future = db.scalars(
        select(m.ActiveAssignment)
        .where(
            m.ActiveAssignment.period_id == period.id,
            m.ActiveAssignment.start_at > now,
        )
        .order_by(m.ActiveAssignment.start_at)
    ).all()
    if not db.scalar(
        select(m.Swap.id).filter_by(
            branch_id=branch.id,
            reason=f"{TAG} · đổi ca cuối tuần",
        )
    ):
        current = services.schedule_assignments(db, published)
        current_snapshot = services.snapshot(db, period, branch)
        for first, second in combinations(future, 2):
            a, b = (db.get(m.Employee, row.employee_id) for row in (first, second))
            if a.id == b.id or not a.user_id or not b.user_id:
                continue
            if a.code not in employees or b.code not in employees:
                continue
            changes = {first.assignment_id: b.id, second.assignment_id: a.id}
            proposed = deepcopy(current)
            for row in proposed:
                row["employee_id"] = changes.get(row["id"], row["employee_id"])
            inputs = deepcopy(current_snapshot)
            candidates = {row["id"]: row for row in inputs["employees"]}
            additions = []
            for employee, target in ((a, second), (b, first)):
                slot = {
                    "start_at": target.start_at.isoformat(),
                    "end_at": target.end_at.isoformat(),
                }
                windows = candidates[employee.id]["availability"]
                if not covered(windows, slot):
                    windows.append(slot)
                    additions.append(
                        m.Availability(
                            employee_id=employee.id,
                            period_id=period.id,
                            start_at=target.start_at,
                            end_at=target.end_at,
                        )
                    )
            if not validate(inputs, proposed, full=True)["valid"]:
                continue
            if additions:
                services.preserve_published(db, branch)
                db.add_all(additions)
                branch.revision += 1
                services.audit(db, owner, "demo.sidebar.swap.availability", period.id)
            swap = api.swap_create(
                schemas.SwapCreate(
                    source_id=first.assignment_id,
                    target_id=second.assignment_id,
                    reason=f"{TAG} · đổi ca cuối tuần",
                ),
                user=employee_user(a.code),
                db=db,
            )
            api.swap_action(
                swap["id"],
                "accept",
                schemas.Version(version=swap["version"]),
                f"sidebar-demo-swap-{period.id}",
                user=employee_user(b.code),
                db=db,
            )
            break

    past = db.scalars(
        select(m.ActiveAssignment)
        .where(
            m.ActiveAssignment.period_id == period.id,
            m.ActiveAssignment.end_at < now,
        )
        .order_by(m.ActiveAssignment.start_at)
    ).all()
    for i, assignment in enumerate(past):
        employee = db.get(m.Employee, assignment.employee_id)
        if not employee.user_id or not db.get(m.User, employee.user_id).active:
            continue
        if db.scalar(
            select(m.WorkCorrection.id).where(
                m.WorkCorrection.employee_id == assignment.employee_id,
                m.WorkCorrection.start_at < assignment.end_at,
                m.WorkCorrection.end_at > assignment.start_at,
                m.WorkCorrection.status.in_(("approved", "pending")),
            )
        ):
            continue
        correction = attendance.create(
            attendance.CorrectionRequest(
                start_at=assignment.start_at + timedelta(minutes=5 + i * 2),
                end_at=assignment.end_at - timedelta(minutes=3 + i),
                reason=f"{TAG} · đối chiếu công và lịch",
            ),
            user=employee_user(employee.code),
            db=db,
        )
        attendance.decide(
            correction["id"],
            "approve",
            attendance.Decision(
                version=correction["version"],
                reason=TAG,
            ),
            user=owner,
            db=db,
        )

    employee = employees["KH001"]
    user = employee_user("KH001")
    if not db.scalar(
        select(m.LeaveRequest.id).filter_by(
            branch_id=branch.id,
            employee_id=employee.id,
            status="pending",
        )
    ):
        leave_type = db.scalars(
            select(m.LeaveType)
            .filter_by(
                branch_id=branch.id,
                active=True,
            )
            .order_by(m.LeaveType.paid)
        ).first()
        start = datetime.combine(monday + timedelta(days=10), time(8), TZ)
        leave.create(
            leave.LeaveCreate(
                type_id=leave_type.id,
                start_at=start,
                end_at=start + timedelta(hours=4),
                reason=f"{TAG} · xin nghỉ nửa buổi để giải quyết việc gia đình",
            ),
            user=user,
            db=db,
        )
    if not db.scalar(
        select(m.ProfileRequest.id).filter_by(
            employee_id=employee.id,
            status="pending",
        )
    ):
        profiles.request_profile(
            profiles.Request(
                name=employee.name,
                reason=f"{TAG} · cập nhật cách hiển thị tên",
            ),
            user=user,
            db=db,
        )

    for code, name, offset, hours in (
        ("KH002", "Nghỉ ca", 11, 4),
        ("KH003", "Nghỉ thai sản", 17, 24 * 5),
    ):
        kind = db.scalar(select(m.LeaveType).filter_by(branch_id=branch.id, name=name))
        if kind is None:
            result = leave.create_type(leave.TypeCreate(name=name), user=owner, db=db)
            kind = db.get(m.LeaveType, result["id"])
        reason = f"{TAG} · mẫu yêu cầu {name.lower()}"
        if not db.scalar(
            select(m.LeaveRequest.id).filter_by(
                branch_id=branch.id,
                employee_id=employees[code].id,
                reason=reason,
            )
        ):
            start = datetime.combine(monday + timedelta(days=offset), time(8), TZ)
            leave.create(
                leave.LeaveCreate(
                    type_id=kind.id,
                    start_at=start,
                    end_at=start + timedelta(hours=hours),
                    reason=reason,
                ),
                user=employee_user(code),
                db=db,
            )

    for kind, title, body in (
        (
            "announcement",
            "Lịch kiểm kê nguyên liệu cuối tuần",
            "Ca chiều Chủ nhật đối chiếu hạt cà phê, sữa và vật tư mang đi trước khi bàn giao.",
        ),
        (
            "message",
            "Bàn giao quầy cho ca chiều",
            "Vui lòng cập nhật sổ bàn giao sau mỗi ca và ghi riêng các nguyên liệu sắp hết.",
        ),
    ):
        if not db.scalar(
            select(m.InternalPost.id)
            .join(m.InternalRevision)
            .where(
                m.InternalPost.branch_id == branch.id,
                m.InternalPost.kind == kind,
                m.InternalRevision.title == title,
            )
        ):
            post = internal_posts.create(
                internal_posts.Create(
                    title=title,
                    body=f"{body}\n\n{TAG}.",
                    kind=kind,
                ),
                user=owner,
                db=db,
            )
            internal_posts.publish(
                post["id"],
                internal_posts.Decision(
                    version=post["version"],
                    reason=TAG,
                ),
                user=owner,
                db=db,
            )

    if not db.get(m.BranchGreeting, branch.id):
        internal_posts.update_greeting(
            internal_posts.GreetingUpdate(
                message="Chào đội KHub Coffee! Nhớ kiểm tra checklist trước khi bàn giao ca.",
                version=0,
            ),
            user=owner,
            db=db,
        )

    title = "Kiểm tra bàn giao quầy cuối ca · Demo"
    if not db.scalar(
        select(m.StaffTask.id).filter_by(branch_id=branch.id, title=title)
    ):
        task = staff_tasks.create(
            staff_tasks.Create(
                employee_id=employee.id,
                title=title,
                description="Đối chiếu tồn ly giấy, vệ sinh máy pha và ghi nhật ký bàn giao.",
                due_at=now + timedelta(days=2),
                checklist=[
                    "Đếm ly và nắp còn lại",
                    "Vệ sinh máy pha",
                    "Ghi sổ bàn giao",
                ],
            ),
            user=owner,
            db=db,
        )
        task = staff_tasks.progress(
            task["id"],
            staff_tasks.Progress(
                version=task["version"],
                done=[True, True, True],
            ),
            user=user,
            db=db,
        )
        staff_tasks.decide(
            task["id"],
            "submit",
            staff_tasks.Action(
                version=task["version"],
                reason=TAG,
            ),
            user=user,
            db=db,
        )

    for kind, reason, extra in (
        ("advance", "Đề nghị tạm ứng lương theo lịch đăng ký.", {"amount_vnd": 350000}),
        ("salary_review", "Đề nghị xem lại đơn giá cho ca phụ trách quầy.", {}),
        ("feedback", "Đề xuất bổ sung bảng kiểm nguyên liệu trước giờ mở cửa.", {}),
        (
            "late_arrival",
            "Đề nghị vào ca muộn để hoàn thành lịch cá nhân.",
            {
                "details": {
                    "day": (now.date() + timedelta(days=2)).isoformat(),
                    "time": "09:00",
                },
            },
        ),
    ):
        # Keep the original details on retry even if the date has changed.
        key = f"sidebar-recording-{month}-{kind}"
        if not db.scalar(
            select(m.StaffServiceRequest.id).filter_by(user_id=user.id, client_key=key)
        ):
            employee_mobile.create_request(
                employee_mobile.ServiceRequest(
                    kind=kind,
                    reason=f"{TAG} · {reason}",
                    client_key=key,
                    **extra,
                ),
                user=user,
                db=db,
            )

    for section, values in {
        "company": {"name": branch.name, "address": branch.address},
        "employees": {"prefix": "KH", "format": "compact"},
        "contracts": {"format": 1},
        "attendance": {"checkout_minutes": 60, "edit_week_days": 45},
        "scheduling": {"allow_preferences": True, "close_sunday": False},
    }.items():
        if not db.get(m.OwnerHrmSettings, (branch.id, section)):
            owner_settings.save(
                section,
                owner_settings.Update(version=0, values=values),
                user=owner,
                db=db,
            )

    if not db.get(m.PayrollFundConfig, owner.id):
        payroll_policy.save_fund_configuration(
            payroll_policy.FundConfiguration(
                version=0,
                scope="branch",
                branch_ids=[branch.id],
                cycle="monthly",
                amount_vnd=42000000,
                note=f"{TAG} · ngân sách quỹ tháng cho một chi nhánh",
            ),
            user=owner,
            db=db,
        )

    assessor = employees["KH001"]
    kpi_key = f"DEMO-KPI-{month}"
    if not db.scalar(
        select(m.KpiAssessment.id).filter_by(branch_id=branch.id, reference=kpi_key)
    ):
        assessment = payroll_finance.assess(
            payroll_finance.Assessment(
                employee_id=assessor.id,
                month=month,
                reference=kpi_key,
                note=TAG,
                criteria=[
                    payroll_finance.Criterion(
                        name="Checklist hoàn tất", target=20, actual=19, weight=60
                    ),
                    payroll_finance.Criterion(
                        name="Ca bàn giao đúng giờ", target=12, actual=12, weight=40
                    ),
                ],
            ),
            f"sidebar-{kpi_key}",
            user=owner,
            db=db,
        )
        payroll_finance.decide_kpi(
            assessment["id"],
            "approve",
            payroll_finance.Decision(
                version=assessment["version"],
                reason=TAG,
            ),
            user=owner,
            db=db,
        )
    approved = db.scalars(
        select(m.KpiAssessment).filter_by(
            branch_id=branch.id,
            reference=kpi_key,
            status="approved",
        )
    ).one()
    for kind, employee_id, options in (
        (
            "insurance",
            employee.id,
            {"social_employee_vnd": 80000, "employer_vnd": 170000},
        ),
        (
            "performance",
            approved.employee_id,
            {"assessment_id": approved.id, "amount_vnd": 250000},
        ),
    ):
        key = f"DEMO-{kind.upper()}-{month}"
        if not db.scalar(
            select(m.PayrollVoucher.id).filter_by(branch_id=branch.id, reference=key)
        ):
            payroll_finance.create_voucher(
                payroll_finance.Voucher(
                    employee_id=employee_id,
                    kind=kind,
                    month=month,
                    reference=key,
                    reason=TAG,
                    **options,
                ),
                f"sidebar-{key}",
                user=owner,
                db=db,
            )

    incident_title = "Hư hỏng bình đánh sữa trong ca · Demo"
    incident = db.scalar(
        select(m.Incident).filter_by(branch_id=branch.id, title=incident_title)
    )
    if not incident:
        item = incidents.create(
            incidents.Report(
                employee_id=employee.id,
                title=incident_title,
                description=f"{TAG} · bình đánh sữa bị móp khi bàn giao quầy.",
                occurred_at=now - timedelta(days=1),
                estimated_vnd=120000,
            ),
            user=owner,
            db=db,
        )
        for action, actor in (
            ("request_response", owner),
            ("respond", user),
            ("propose", owner),
            ("accept", user),
        ):
            item = incidents.transition(
                item["id"],
                action,
                incidents.Decision(
                    version=item["version"],
                    reason=TAG,
                    verified_vnd=120000,
                    proposed_vnd=80000,
                ),
                user=actor,
                db=db,
            )
        incident = db.get(m.Incident, item["id"])
    debit_key = f"DEMO-DEBIT-{month}"
    if not db.scalar(
        select(m.PayrollVoucher.id).filter_by(branch_id=branch.id, reference=debit_key)
    ):
        payroll_finance.create_voucher(
            payroll_finance.Voucher(
                employee_id=employee.id,
                kind="debit",
                month=month,
                reference=debit_key,
                reason=TAG,
                amount_vnd=40000,
                incident_id=incident.id,
            ),
            f"sidebar-{debit_key}",
            user=owner,
            db=db,
        )

    # A closed demo month is required for salary structure and amounts due.
    access = db.get(m.PayrollAccess, branch.id)
    if access is None:
        access = m.PayrollAccess(
            branch_id=branch.id, plan_name="Demo", expires_at=now + timedelta(hours=1)
        )
        db.add(access)
        db.flush()
        remove_access = True
    else:
        remove_access = False
    for code in ("KH002", "KH003"):
        emp = employees[code]
        if db.scalar(
            select(m.Payroll.id).filter_by(employee_id=emp.id, month=previous)
        ):
            continue
        vouchers = db.scalars(
            select(m.PayrollVoucher).filter_by(
                employee_id=emp.id,
                month=previous,
            )
        ).all()
        if any(
            v.kind != "credit" or "giả định phục vụ trình diễn" not in v.reason
            for v in vouchers
        ):
            continue
        if not db.scalar(
            select(m.ApprovedWork.id).where(
                m.ApprovedWork.employee_id == emp.id,
                m.ApprovedWork.start_at >= payroll.month_bounds(previous)[0],
                m.ApprovedWork.end_at < payroll.month_bounds(previous)[1],
            )
        ):
            start = datetime.fromisoformat(f"{previous}-16T08:00:00+07:00")
            item = attendance.create(
                attendance.CorrectionRequest(
                    start_at=start,
                    end_at=start + timedelta(hours=5),
                    reason=TAG,
                ),
                user=employee_user(code),
                db=db,
            )
            attendance.decide(
                item["id"],
                "approve",
                attendance.Decision(
                    version=item["version"],
                    reason=TAG,
                ),
                user=owner,
                db=db,
            )
        for voucher in vouchers:
            if voucher.status == "draft":
                payroll_finance.decide_voucher(
                    voucher.id,
                    "approve",
                    payroll_finance.Decision(
                        version=voucher.version,
                        reason=TAG,
                    ),
                    user=owner,
                    db=db,
                )
        data = payroll.Generate(employee_id=emp.id, month=previous)
        data.fingerprint = payroll.preview(data, user=owner, db=db)["fingerprint"]
        draft = payroll.generate(data, user=owner, db=db)
        payroll.approve(
            draft["id"], payroll.Approve(version=draft["version"]), user=owner, db=db
        )
    if remove_access:
        db.delete(access)
        db.flush()

    for report_month in (month, previous, "2026-10"):
        print(
            report_month,
            {
                kind: len(
                    hr_reports.report(kind, report_month, user=owner, db=db)["items"]
                )
                for kind in KINDS
            },
        )
    print(
        "Weeks:", period.start_at.date(), published.state, next_period.start_at.date()
    )


if __name__ == "__main__":
    parser = argparse.ArgumentParser()
    parser.add_argument("--apply", action="store_true")
    args = parser.parse_args()
    with SessionLocal() as session:
        seed(session)
        if args.apply:
            session.commit()
        else:
            session.rollback()
    print("Committed" if args.apply else "Dry run rolled back")
