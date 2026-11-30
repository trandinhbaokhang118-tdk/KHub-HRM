"""Remove decision-note character caps without changing request content rules."""

from alembic import op
import sqlalchemy as sa

revision = "0046"
down_revision = "0045"
branch_labels = depends_on = None


def upgrade():
    for table, column in (
        ("work_decisions", "reason"),
        ("leave_requests", "decision_reason"),
        ("leave_decisions", "reason"),
        ("profile_requests", "decision_reason"),
        ("profile_events", "reason"),
        ("staff_task_events", "reason"),
        ("approval_case_events", "reason"),
    ):
        op.alter_column(table, column, type_=sa.Text())


def downgrade():
    raise RuntimeError("Preserve full decision history; use a forward migration.")
