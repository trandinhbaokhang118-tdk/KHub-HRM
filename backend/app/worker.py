from .employee_mobile import run_chat_reminders
import logging
import time
from datetime import timedelta
from sqlalchemy import select, or_
from .db import SessionLocal
from .models import Job, Branch, Schedule, now
from .optimizer import solve
from .task_rules import run_due_once, remind_tasks
from .employee_mail import run_mail_once
from .registration_settings import run_registration_reviews
from .payroll_delivery import run_reminders
from .salary_settings import run_salary_jobs
from .private_files import purge_expired_once
from .google_auth import purge_google_flows_once
from .attendance_device import purge_once as purge_attendance_once
from .mobile_push import run_push_once, run_shift_reminders

log = logging.getLogger("khub.worker")


def run_once():
    with SessionLocal.begin() as db:
        job = db.scalar(
            select(Job)
            .where(
                or_(
                    Job.status == "queued",
                    (Job.status == "running") & (Job.lease_until < now()),
                )
            )
            .order_by(Job.created_at)
            .with_for_update(skip_locked=True)
            .limit(1)
        )
        if not job:
            return False
        if job.attempts >= 3:
            job.status = "failed"
            job.result = {"message": "Worker đã thử lại ba lần."}
            return True
        job.status, job.lease_until = "running", now() + timedelta(seconds=60)
        job.attempts += 1
        job_id, attempt, snapshot = job.id, job.attempts, job.snapshot
    try:
        result = solve(snapshot)
    except Exception:
        log.exception("Solver failed job=%s", job_id)
        result = {
            "solver_status": "MODEL_INVALID",
            "message": "Không thể chạy mô hình. Kiểm tra log worker.",
        }
    with SessionLocal.begin() as db:
        job = db.scalar(select(Job).where(Job.id == job_id).with_for_update())
        if job.attempts != attempt or job.status != "running":
            return True
        branch, schedule = (
            db.get(Branch, job.branch_id),
            db.get(Schedule, job.schedule_id),
        )
        job.status = (
            "stale"
            if branch.revision != job.input_revision
            or schedule.version != job.schedule_version
            else "completed"
        )
        job.result = result
        job.lease_until = None
    return True


def main():
    logging.basicConfig(level=logging.INFO)
    last_purge = 0.0
    last_task_reminder = 0.0
    while True:
        try:
            solver_work = run_once()
            task_work = run_due_once()
            mail_work = run_mail_once()
            push_work = run_push_once()
            if time.monotonic() - last_task_reminder >= 15:
                last_task_reminder = time.monotonic()
                remind_tasks()
            if time.monotonic() - last_purge >= 60:
                run_chat_reminders()
                run_reminders()
                run_shift_reminders()
                run_registration_reviews()
                purge_expired_once()
                purge_google_flows_once()
                purge_attendance_once()
                last_purge = time.monotonic()
                run_salary_jobs()
            if not solver_work and not task_work and not mail_work and not push_work:
                time.sleep(1)
        except Exception:
            log.exception("Worker iteration failed")
            time.sleep(3)


if __name__ == "__main__":
    main()
