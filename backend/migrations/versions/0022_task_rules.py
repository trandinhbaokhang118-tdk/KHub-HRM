"""Recurring staff tasks, each scheduled occurrence at most once."""

from alembic import op
import sqlalchemy as sa
from sqlalchemy.dialects.postgresql import JSONB

revision = "0022"
down_revision = "0021"
branch_labels = None
depends_on = None


def upgrade():
    op.create_table(
        "task_rules",
        sa.Column("id", sa.String(36), primary_key=True),
        sa.Column(
            "branch_id", sa.String(36), sa.ForeignKey("branches.id"), nullable=False
        ),
        sa.Column(
            "employee_id", sa.String(36), sa.ForeignKey("employees.id"), nullable=False
        ),
        sa.Column(
            "created_by", sa.String(36), sa.ForeignKey("users.id"), nullable=False
        ),
        sa.Column("title", sa.String(120), nullable=False),
        sa.Column("description", sa.String(2000), nullable=False),
        sa.Column("checklist", JSONB(), nullable=False),
        sa.Column("weekdays", JSONB(), nullable=False),
        sa.Column("run_time", sa.String(5), nullable=False),
        sa.Column("due_minutes", sa.Integer(), nullable=False),
        sa.Column("next_run_at", sa.DateTime(timezone=True), nullable=False),
        sa.Column("active", sa.Boolean(), nullable=False),
        sa.Column("version", sa.Integer(), nullable=False),
        sa.Column("last_result", sa.String(240), nullable=False),
        sa.CheckConstraint("due_minutes >= 1 AND due_minutes <= 1440"),
    )
    for column in ("branch_id", "next_run_at"):
        op.create_index("ix_task_rules_" + column, "task_rules", [column])
    op.create_table(
        "task_occurrences",
        sa.Column("id", sa.String(36), primary_key=True),
        sa.Column(
            "rule_id", sa.String(36), sa.ForeignKey("task_rules.id"), nullable=False
        ),
        sa.Column("run_at", sa.DateTime(timezone=True), nullable=False),
        sa.Column(
            "task_id", sa.String(36), sa.ForeignKey("staff_tasks.id"), unique=True
        ),
        sa.Column("status", sa.String(20), nullable=False),
        sa.Column("created_at", sa.DateTime(timezone=True), nullable=False),
        sa.UniqueConstraint("rule_id", "run_at"),
        sa.CheckConstraint("status in ('created','skipped')"),
        sa.CheckConstraint("(status = 'created') = (task_id IS NOT NULL)"),
    )
    op.create_index("ix_task_occurrences_rule_id", "task_occurrences", ["rule_id"])


def downgrade():
    op.drop_table("task_occurrences")
    op.drop_table("task_rules")
