"""Read-only reports with explicit source and missing-data semantics."""

from datetime import datetime, timedelta
from typing import Literal
from hashlib import sha256

from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy import select, func

from . import models as m
from .attendance import HCM, daily_segments
from .db import get_db
from .payroll import month_bounds
from .security import manager
from .payroll_policy import effective_policy

router = APIRouter(prefix="/api/v1/hr-reports")
ReportKind = Literal[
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
]
FINANCIAL = {"salary", "fund", "raises"}


@router.get("/{kind}")
def report(
    kind: ReportKind,
    month: str = Query(pattern=r"^\d{4}-\d{2}$"),
    user=Depends(manager),
    db=Depends(get_db),
):
    first, end = month_bounds(month)
    if kind in FINANCIAL and user.role != "owner":
        raise HTTPException(403, "Chỉ chủ cơ sở được đọc báo cáo tài chính.")
    result = {
        "kind": kind,
        "month": month,
        "timezone": "Asia/Ho_Chi_Minh",
        "availability": "available",
        "source": "",
        "notes": [],
        "columns": [],
        "items": [],
        "totals": {},
    }

    def table(columns, items, source, notes=(), totals=None):
        result.update(
            columns=[{"key": key, "label": label} for key, label in columns],
            items=items,
            source=source,
            notes=list(notes),
            totals=totals or {},
        )
        return result

    if kind == "devices":
        evidence = db.execute(
            select(m.AttendanceEvent, m.AttendanceSession, m.Employee.name)
            .join(
                m.AttendanceSession,
                m.AttendanceSession.id == m.AttendanceEvent.session_id,
            )
            .join(m.Employee, m.Employee.id == m.AttendanceSession.employee_id)
            .where(
                m.AttendanceSession.branch_id == user.branch_id,
                m.AttendanceEvent.server_time >= first,
                m.AttendanceEvent.server_time < end,
                m.AttendanceEvent.credential_id.is_not(None),
            )
            .order_by(m.AttendanceEvent.server_time)
        ).all()
        if evidence:
            rows = [
                {
                    "name": name,
                    "credential": sha256(event.credential_id.encode()).hexdigest()[:16],
                    "action": "Vào" if event.kind == "in" else "Ra",
                    "time": event.server_time.astimezone(HCM).isoformat(),
                    "backup": "Có thể đồng bộ"
                    if event.proof.get("backed_up")
                    else "Không báo sao lưu",
                    "face": "Đã khớp mẫu"
                    if event.proof.get("face") == "provider_matched"
                    else "Không yêu cầu",
                    "status": session.status,
                }
                for event, session, name in evidence
            ]
            return table(
                [
                    ("name", "Nhân viên"),
                    ("credential", "Dấu vân khóa công khai"),
                    ("action", "Sự kiện"),
                    ("time", "Giờ server HCM"),
                    ("backup", "Passkey"),
                    ("face", "Camera"),
                    ("status", "Phiên"),
                ],
                rows,
                "Sự kiện WebAuthn/GPS đã ghi, không phải số công trả lương",
                [
                    "Một credential không được chuyển sang tài khoản khác. Passkey có thể đồng bộ; không thể suy cùng phần cứng hoặc không gian lận từ fingerprint. Không lưu private key hoặc tọa độ chính xác trong báo cáo."
                ],
                {
                    "Sự kiện": len(rows),
                    "Khóa khác nhau": len({r["credential"] for r in rows}),
                },
            )
        branch = db.get(m.Branch, user.branch_id)
        if branch.demo:
            employees = db.execute(
                select(m.Employee.name, func.min(m.ActiveAssignment.start_at))
                .join(
                    m.ActiveAssignment, m.ActiveAssignment.employee_id == m.Employee.id
                )
                .where(
                    m.ActiveAssignment.branch_id == branch.id,
                    m.ActiveAssignment.start_at >= first,
                    m.ActiveAssignment.start_at < end,
                )
                .group_by(m.Employee.id, m.Employee.name)
                .order_by(func.min(m.ActiveAssignment.start_at), m.Employee.id)
                .limit(2)
            ).all()
            if employees:
                return table(
                    [
                        ("name", "Nhân viên"),
                        ("device", "Thiết bị mô phỏng"),
                        ("time", "Giờ ca HCM"),
                        ("status", "Trạng thái"),
                    ],
                    [
                        {
                            "name": name,
                            "device": "Máy lễ tân · Demo 01",
                            "time": start.astimezone(HCM).isoformat(),
                            "status": "Mô phỏng",
                        }
                        for name, start in employees
                    ],
                    "Dữ liệu mô phỏng thiết bị · chi nhánh demo",
                    [
                        "Các lượt dùng thiết bị mẫu minh họa báo cáo. Đây là dữ liệu mô phỏng, không dùng để xác minh chấm công."
                    ],
                    {"Dòng mô phỏng": len(employees)},
                )
        result.update(
            availability="unavailable",
            source="Chưa có sự kiện thiết bị T20/T21 trong tháng",
            notes=[
                "Công điều chỉnh không chứa credential thiết bị. Không thể kết luận trùng thiết bị hoặc không có bất thường từ nguồn này."
            ],
        )
        return result
    employees = db.scalars(
        select(m.Employee)
        .where(m.Employee.branch_id == user.branch_id)
        .order_by(m.Employee.name, m.Employee.id)
    ).all()
    names = {e.id: e.name for e in employees}
    if kind == "personnel":
        departments = dict(db.execute(select(m.Department.id, m.Department.name)).all())
        rows = [
            {
                "code": e.code,
                "name": e.name,
                "position": e.position,
                "department": departments.get(e.department_id, "Chưa phân bộ phận"),
                "status": "Đang làm" if e.active else "Ngừng hoạt động",
                "account": "Có" if e.user_id else "Chưa có",
            }
            for e in employees
        ]
        return table(
            [
                ("code", "Mã"),
                ("name", "Nhân viên"),
                ("position", "Chức vụ"),
                ("department", "Bộ phận"),
                ("status", "Trạng thái"),
                ("account", "Tài khoản"),
            ],
            rows,
            "Hồ sơ nhân viên hiện tại",
            ["Danh sách hiện tại, không phải ảnh chụp số nhân viên tại tháng lịch sử."],
            {
                "Đang làm": sum(e.active for e in employees),
                "Ngừng hoạt động": sum(not e.active for e in employees),
            },
        )
    if kind in {"salary", "fund"}:
        payrolls = db.scalars(
            select(m.Payroll)
            .where(m.Payroll.branch_id == user.branch_id, m.Payroll.month == month)
            .order_by(m.Payroll.employee_id)
        ).all()
        payments = (
            dict(
                db.execute(
                    select(
                        m.PayrollPayment.payroll_id,
                        func.sum(m.PayrollPayment.amount_vnd),
                    )
                    .where(
                        m.PayrollPayment.payroll_id.in_([p.id for p in payrolls]),
                        ~select(m.PayrollPaymentReversal.id)
                        .where(
                            m.PayrollPaymentReversal.payment_id == m.PayrollPayment.id
                        )
                        .exists(),
                    )
                    .group_by(m.PayrollPayment.payroll_id)
                ).all()
            )
            if payrolls
            else {}
        )
        approved = [p for p in payrolls if p.status == "approved"]
        if kind == "salary":
            rows = [
                {
                    "name": names.get(p.employee_id, ""),
                    "base": p.snapshot.get("base_vnd", p.total_vnd),
                    "credit": p.snapshot.get("credits_vnd", 0),
                    "statutory": p.snapshot.get("statutory_vnd", 0),
                    "debit": p.snapshot.get("deductions_vnd", 0),
                    "employer": p.snapshot.get("employer_insurance_vnd", 0),
                    "union": p.snapshot.get("employer_union_vnd", 0),
                    "total": p.payable_vnd,
                }
                for p in approved
            ]
            return table(
                [
                    ("name", "Nhân viên"),
                    ("base", "Lương công thực VND"),
                    ("credit", "Cộng/thưởng VND"),
                    ("statutory", "BH/thuế VND"),
                    ("debit", "Bồi thường VND"),
                    ("employer", "BH doanh nghiệp VND"),
                    ("union", "Công đoàn doanh nghiệp VND"),
                    ("total", "Phải trả VND"),
                ],
                rows,
                "Snapshot bảng lương đã chốt",
                [
                    "Không tính nháp. Chi phí bảo hiểm doanh nghiệp tách khỏi phải trả nhân viên."
                ],
                {"Phải trả VND": sum(p.payable_vnd for p in approved)},
            )
        due = sum(p.payable_vnd for p in approved)
        paid = sum(payments.get(p.id, 0) for p in approved)
        budget = effective_policy(
            db, user.branch_id, "budget", first.date().isoformat()
        )
        totals = {
            "Đã chốt VND": due,
            "Đã trả VND": paid,
            "Còn phải trả VND": due - paid,
            "Chi phí BH doanh nghiệp VND": sum(
                p.snapshot.get("employer_insurance_vnd", 0) for p in approved
            ),
            "Chi phí công đoàn doanh nghiệp VND": sum(
                p.snapshot.get("employer_union_vnd", 0) for p in approved
            ),
        }
        notes = [
            "Tổng chỉ gồm kỳ đã chốt; không suy khoản nháp thành nghĩa vụ đã duyệt."
        ]
        if budget and budget.active:
            target = budget.config["amount_vnd"]
            totals.update(
                {
                    "Mục tiêu quỹ VND": target,
                    "Chênh nghĩa vụ so mục tiêu VND": due - target,
                }
            )
            notes.append(
                f"Mục tiêu quỹ theo cấu hình {budget.reference} v{budget.version}, có hiệu lực đầu tháng. So sánh tiền phải trả nhân viên; chưa cộng chi phí BH doanh nghiệp."
            )
        else:
            notes.append("Chưa có hạn mức ngân sách có hiệu lực đầu tháng.")
        rows = [
            {
                "name": names.get(p.employee_id, ""),
                "status": "Đã chốt" if p.status == "approved" else "Nháp",
                "total": p.payable_vnd,
                "paid": payments.get(p.id, 0),
                "remaining": p.payable_vnd - payments.get(p.id, 0),
            }
            for p in payrolls
        ]
        return table(
            [
                ("name", "Nhân viên"),
                ("status", "Nguồn"),
                ("total", "Phải trả VND"),
                ("paid", "Đã trả VND"),
                ("remaining", "Còn phải trả VND"),
            ],
            rows,
            "Bảng lương và sổ ghi nhận thanh toán",
            notes,
            totals,
        )
    if kind == "raises":
        rates = db.scalars(
            select(m.WageRate)
            .where(
                m.WageRate.retired_at.is_(None), m.WageRate.branch_id == user.branch_id
            )
            .order_by(m.WageRate.employee_id, m.WageRate.effective_day)
        ).all()
        previous, rows = {}, []
        for rate in rates:
            old = previous.get(rate.employee_id)
            if rate.effective_day.startswith(month):
                rows.append(
                    {
                        "name": names.get(rate.employee_id, ""),
                        "day": rate.effective_day,
                        "before": (old.monthly_vnd or old.hourly_vnd)
                        if old
                        else "Chưa có",
                        "after": rate.monthly_vnd or rate.hourly_vnd,
                        "basis": "Tháng" if rate.monthly_vnd else "Giờ",
                        "change": (rate.monthly_vnd or rate.hourly_vnd)
                        - (old.monthly_vnd or old.hourly_vnd)
                        if old and bool(old.monthly_vnd) == bool(rate.monthly_vnd)
                        else "Khởi tạo",
                        "reason": rate.reason,
                    }
                )
            previous[rate.employee_id] = rate
        return table(
            [
                ("name", "Nhân viên"),
                ("day", "Hiệu lực"),
                ("basis", "Hình thức"),
                ("before", "Đơn giá cũ VND"),
                ("after", "Đơn giá mới VND"),
                ("change", "Thay đổi"),
                ("reason", "Căn cứ"),
            ],
            rows,
            "Lịch sử đơn giá đã lưu",
            [
                "Không có lần tăng tự động được suy diễn. Tháng lọc theo ngày hiệu lực, gồm cả giảm và khởi tạo đơn giá."
            ],
        )
    if kind == "tasks":
        tasks = db.scalars(
            select(m.StaffTask)
            .where(
                m.StaffTask.branch_id == user.branch_id,
                m.StaffTask.due_at >= first,
                m.StaffTask.due_at < end,
            )
            .order_by(m.StaffTask.due_at, m.StaffTask.id)
        ).all()
        labels = {
            "assigned": "Đã giao",
            "submitted": "Chờ duyệt",
            "completed": "Hoàn thành",
            "cancelled": "Đã hủy",
        }
        rows = [
            {
                "name": names.get(t.employee_id, ""),
                "title": t.title,
                "due": t.due_at.astimezone(HCM).isoformat(),
                "status": labels[t.status],
                "overdue": "Có"
                if t.due_at < m.now() and t.status in {"assigned", "submitted"}
                else "Không",
            }
            for t in tasks
        ]
        return table(
            [
                ("name", "Nhân viên"),
                ("title", "Công việc"),
                ("due", "Hạn HCM"),
                ("status", "Trạng thái hiện tại"),
                ("overdue", "Quá hạn chưa duyệt"),
            ],
            rows,
            "Công việc có hạn trong tháng",
            ["Trạng thái tại lúc xem; không tự gọi việc gửi duyệt là đã hoàn thành."],
            {
                "Tổng việc": len(tasks),
                "Hoàn thành": sum(t.status == "completed" for t in tasks),
            },
        )
    assignments = db.scalars(
        select(m.ActiveAssignment)
        .where(
            m.ActiveAssignment.branch_id == user.branch_id,
            m.ActiveAssignment.start_at < end,
            m.ActiveAssignment.end_at > first,
        )
        .order_by(m.ActiveAssignment.start_at, m.ActiveAssignment.id)
    ).all()
    if kind == "hourly":
        buckets = {}
        for a in assignments:
            cursor = (
                max(a.start_at, first)
                .astimezone(HCM)
                .replace(minute=0, second=0, microsecond=0)
            )
            while cursor < min(a.end_at, end):
                stop = cursor + timedelta(hours=1)
                seconds = int(
                    (
                        min(stop, a.end_at, end) - max(cursor, a.start_at, first)
                    ).total_seconds()
                )
                if seconds > 0:
                    bucket = buckets.setdefault(
                        cursor.isoformat(), {"employees": set(), "seconds": 0}
                    )
                    bucket["employees"].add(a.employee_id)
                    bucket["seconds"] += seconds
                cursor = stop
        rows = [
            {
                "hour": hour,
                "people": len(value["employees"]),
                "seconds": value["seconds"],
            }
            for hour, value in sorted(buckets.items())
        ]
        return table(
            [
                ("hour", "Khung giờ HCM"),
                ("people", "Người có phân công giao khung"),
                ("seconds", "Tổng giây phân công"),
            ],
            rows,
            "ActiveAssignment lịch công bố hiện hành",
            [
                "Số người có ít nhất một khoảng phân công giao khung giờ; không có nghĩa tất cả cùng hiện diện cả giờ. Không phải giờ công thực."
            ],
            {"Giây phân công": sum(r["seconds"] for r in rows)},
        )
    if kind == "staffing":
        schedules = db.scalars(
            select(m.Schedule)
            .join(m.Period, m.Period.id == m.Schedule.period_id)
            .where(
                m.Period.branch_id == user.branch_id,
                m.Schedule.state == "published",
                m.Period.start_at < end,
                m.Period.end_at > first,
            )
        ).all()
        active_ids = {a.assignment_id for a in assignments}
        allocated = (
            db.scalars(
                select(m.Assignment).where(m.Assignment.id.in_(active_ids))
            ).all()
            if active_ids
            else []
        )
        rows = []
        for schedule in schedules:
            for shift in (schedule.publication_snapshot or {}).get("shifts", []):
                start, stop = (
                    datetime.fromisoformat(shift["start_at"]),
                    datetime.fromisoformat(shift["end_at"]),
                )
                if start >= end or stop <= first:
                    continue
                for req in shift["requirements"]:
                    count = sum(
                        a.schedule_id == schedule.id
                        and a.shift_id == shift["id"]
                        and a.requirement_id == req["id"]
                        for a in allocated
                    )
                    rows.append(
                        {
                            "shift": shift["label"],
                            "start": start.astimezone(HCM).isoformat(),
                            "requirement": req["label"],
                            "required": req["headcount"],
                            "assigned": count,
                            "missing": max(0, req["headcount"] - count),
                            "revision": schedule.revision,
                        }
                    )
        staffing_notes = [
            "Định biên ca theo nhu cầu đã công bố; mục tiêu hồ sơ là thước đo riêng, không cộng vào lượt phân công."
        ]
        target_policy = effective_policy(
            db, user.branch_id, "staffing", first.date().isoformat()
        )
        if target_policy and target_policy.active:
            staffing_notes.append(
                f"Mục tiêu hồ sơ theo cấu hình {target_policy.reference} v{target_policy.version}; đối chiếu roster đang hoạt động tại lúc xem."
            )
            for target in target_policy.config["targets"]:
                actual = sum(
                    e.active and e.position.casefold() == target["position"].casefold()
                    for e in employees
                )
                staffing_notes.append(
                    f"{target['position']}: hiện tại {actual}/{target['headcount']} người; thiếu {max(0, target['headcount'] - actual)}."
                )
        else:
            staffing_notes.append("Chưa có mục tiêu hồ sơ có hiệu lực đầu tháng.")
        return table(
            [
                ("shift", "Ca"),
                ("start", "Bắt đầu HCM"),
                ("requirement", "Vị trí yêu cầu"),
                ("required", "Nhu cầu"),
                ("assigned", "Phân công"),
                ("missing", "Thiếu"),
                ("revision", "Bản công bố"),
            ],
            rows,
            "Nhu cầu snapshot lịch công bố và ActiveAssignment",
            staffing_notes,
            {
                "Nhu cầu lượt": sum(r["required"] for r in rows),
                "Đã phân công lượt": sum(r["assigned"] for r in rows),
                "Thiếu lượt": sum(r["missing"] for r in rows),
            },
        )
    works = db.scalars(
        select(m.ApprovedWork)
        .where(
            m.ApprovedWork.replaced_by.is_(None),
            m.ApprovedWork.branch_id == user.branch_id,
            m.ApprovedWork.start_at < end,
            m.ApprovedWork.end_at > first,
        )
        .order_by(m.ApprovedWork.start_at, m.ApprovedWork.id)
    ).all()
    if kind == "attendance":
        device_corrections = set(
            db.scalars(
                select(m.AttendanceSession.correction_id).where(
                    m.AttendanceSession.branch_id == user.branch_id,
                    m.AttendanceSession.correction_id.is_not(None),
                )
            ).all()
        )
        rows = []
        for work in works:
            for day, seconds in daily_segments(work):
                if day.strftime("%Y-%m") == month:
                    rows.append(
                        {
                            "name": names.get(work.employee_id, ""),
                            "day": day.isoformat(),
                            "seconds": seconds,
                            "source": "Phiên thiết bị đã đối chiếu"
                            if work.correction_id in device_corrections
                            else "Công ngoại lệ đã duyệt",
                            "reference": work.correction_id,
                        }
                    )
        return table(
            [
                ("name", "Nhân viên"),
                ("day", "Ngày HCM"),
                ("seconds", "Giây công trừ nghỉ"),
                ("source", "Nguồn"),
                ("reference", "Mã yêu cầu"),
            ],
            rows,
            "ApprovedWork, chia ngày Asia/Ho_Chi_Minh",
            [
                "Chỉ công đã duyệt độc lập. Nguồn thiết bị và ngoại lệ được ghi riêng; giờ phân công không tính công."
            ],
            {"Giây công": sum(r["seconds"] for r in rows)},
        )
    # A loose time overlap is insufficient to infer a violation. Only a unique
    # one-to-one match is compared; ambiguous/missing mappings remain explicit.
    rows, unmatched = [], 0
    for a in assignments:
        candidates = [
            w
            for w in works
            if w.employee_id == a.employee_id
            and w.start_at < a.end_at
            and w.end_at > a.start_at
        ]
        if len(candidates) != 1:
            unmatched += 1
            continue
        w = candidates[0]
        if (
            sum(
                x.employee_id == w.employee_id
                and x.start_at < w.end_at
                and x.end_at > w.start_at
                for x in assignments
            )
            != 1
        ):
            unmatched += 1
            continue
        rows.append(
            {
                "name": names.get(a.employee_id, ""),
                "scheduled": a.start_at.astimezone(HCM).isoformat(),
                "actual": w.start_at.astimezone(HCM).isoformat(),
                "late": max(0, int((w.start_at - a.start_at).total_seconds())),
                "early": max(0, int((a.end_at - w.end_at).total_seconds())),
                "source": w.correction_id,
            }
        )
    return table(
        [
            ("name", "Nhân viên"),
            ("scheduled", "Bắt đầu phân công HCM"),
            ("actual", "Bắt đầu công điều chỉnh HCM"),
            ("late", "Chênh đến muộn giây"),
            ("early", "Chênh về sớm giây"),
            ("source", "Mã công"),
        ],
        rows,
        "So sánh công điều chỉnh đã duyệt với lịch công bố hiện hành",
        [
            "Chỉ ghép 1-1 duy nhất theo khoảng giao. Không kết luận vi phạm, không tự phạt/trừ tiền. Không có khoảng giao hoặc ghép không rõ được đếm riêng."
        ],
        {"Đã đối chiếu": len(rows), "Chưa ghép duy nhất": unmatched},
    )
