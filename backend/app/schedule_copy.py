from collections import defaultdict
from datetime import datetime

from fastapi import HTTPException
from sqlalchemy import select

from . import models as m
from . import services as svc
from .authorization import employee_condition
from .owner_settings import check_overnight, schedule_window


def requirement_key(requirement):
    return (
        requirement["label"],
        requirement.get("position_id"),
        tuple(sorted(requirement["skills"].items())),
    )


def copy_schedule(db, user, branch, target_id, data):
    target = svc.scoped(db, m.Period, target_id, branch.id)
    source = svc.scoped(db, m.Period, data.source_period_id, branch.id)
    if source.end_at > target.start_at:
        raise HTTPException(422, "Chọn tuần đích sau tuần nguồn.")
    schedule_window(db, branch.id, target.start_at)

    if data.department_id:
        department = db.get(m.Department, data.department_id)
        if not department or department.organization_id != branch.organization_id:
            raise HTTPException(404, "Không tìm thấy bộ phận trong doanh nghiệp.")

    source_schedule = db.scalar(
        select(m.Schedule)
        .where(
            m.Schedule.period_id == source.id,
            m.Schedule.state.in_(("draft", "published")),
        )
        .order_by((m.Schedule.state == "draft").desc(), m.Schedule.revision.desc())
        .limit(1)
    )
    if not source_schedule:
        raise HTTPException(409, "Tuần nguồn chưa có lịch để sao chép.")
    target_schedules = db.scalars(
        select(m.Schedule).where(m.Schedule.period_id == target.id)
    ).all()
    if any(item.state == "published" for item in target_schedules):
        raise HTTPException(409, "Tuần đích đã công bố. Chọn tuần chưa công bố.")
    draft = next((item for item in target_schedules if item.state == "draft"), None)

    source_shifts = {
        shift["id"]: shift
        for shift in svc.snapshot(db, source, branch, source_schedule)["shifts"]
    }
    assignments = (
        select(m.Assignment)
        .join(m.Employee, m.Employee.id == m.Assignment.employee_id)
        .where(
            m.Assignment.schedule_id == source_schedule.id,
            m.Employee.branch_id == branch.id,
            employee_condition(db, m.Employee.id),
        )
        .order_by(m.Assignment.shift_id, m.Assignment.employee_id)
    )
    if data.department_id:
        assignments = assignments.where(m.Employee.department_id == data.department_id)
    groups = defaultdict(list)
    for assignment in db.scalars(assignments):
        shift = source_shifts[assignment.shift_id]
        if data.include_extra or not shift.get("is_extra"):
            groups[assignment.shift_id].append(assignment)
    if not groups:
        raise HTTPException(422, "Không có phân công phù hợp để sao chép.")

    if draft is None:
        draft = svc.draft(db, target, branch)
        svc.audit(db, user, "schedule.draft", draft.id)
    existing = {
        (item.employee_id, item.shift_id): item.requirement_id
        for item in db.scalars(
            select(m.Assignment).where(m.Assignment.schedule_id == draft.id)
        )
    }
    targets = defaultdict(list)
    for shift in db.scalars(select(m.Shift).where(m.Shift.period_id == target.id)):
        targets[(shift.label, shift.start_at, shift.end_at, shift.is_extra)].append(
            shift
        )
    offset = target.start_at - source.start_at
    created = copied = 0
    used = set()
    for shift_id, rows in groups.items():
        origin = source_shifts[shift_id]
        start = datetime.fromisoformat(origin["start_at"]) + offset
        end = datetime.fromisoformat(origin["end_at"]) + offset
        if not target.start_at <= start < target.end_at:
            raise HTTPException(422, "Có ca nằm ngoài thời gian tuần đích.")
        identity = (origin["label"], start, end, bool(origin.get("is_extra")))
        matches = targets.get(identity, [])
        if len(matches) > 1 or (matches and matches[0].id in used):
            raise HTTPException(
                409, f"Có nhiều ca trùng tên và giờ: {origin['label']}."
            )
        if matches:
            shift = matches[0]
            if shift.is_extra and shift.settings != origin.get("settings", {}):
                raise HTTPException(
                    409, f"Cấu hình ca phát sinh khác nhau: {shift.label}."
                )
        else:
            check_overnight(db, branch.id, start, end)
            shift = m.Shift(
                period_id=target.id,
                label=identity[0],
                start_at=start,
                end_at=end,
                is_extra=identity[3],
                settings=origin.get("settings", {}),
            )
            db.add(shift)
            db.flush()
            targets[identity].append(shift)
            for req in origin["requirements"]:
                db.add(
                    m.Requirement(
                        shift_id=shift.id,
                        label=req["label"],
                        headcount=req["headcount"],
                        skills=req["skills"],
                        position_id=req.get("position_id"),
                    )
                )
            db.flush()
            svc.audit(db, user, "shift.create", shift.id)
            created += 1
        used.add(shift.id)
        target_requirements = defaultdict(list)
        for req in svc.shift_dict(db, shift)["requirements"]:
            target_requirements[requirement_key(req)].append(req["id"])
        source_requirements = {req["id"]: req for req in origin["requirements"]}
        for item in rows:
            reqs = target_requirements[
                requirement_key(source_requirements[item.requirement_id])
            ]
            if len(reqs) != 1:
                raise HTTPException(
                    409, f"Vị trí của ca đích không khớp: {shift.label}."
                )
            requirement_id = reqs[0]
            previous = existing.get((item.employee_id, shift.id))
            if previous == requirement_id:
                continue
            if previous:
                raise HTTPException(
                    409, f"Ca {shift.label} đã phân công ở vị trí khác."
                )
            db.add(
                m.Assignment(
                    schedule_id=draft.id,
                    employee_id=item.employee_id,
                    shift_id=shift.id,
                    requirement_id=requirement_id,
                    locked=item.locked,
                )
            )
            copied += 1

    if copied:
        db.flush()
        svc.demand_valid(svc.check_rules(db, draft, branch))
        branch.revision += 1
        draft.version += 1
        draft.input_revision = branch.revision
        svc.audit(db, user, "schedule.copy", draft.id)
    return {
        "schedule_id": draft.id,
        "copied_assignments": copied,
        "created_shifts": created,
    }
