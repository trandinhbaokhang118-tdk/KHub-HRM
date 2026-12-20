"""Recurring schedule options and per-task reminders."""

from alembic import op
import sqlalchemy as sa
from sqlalchemy.dialects.postgresql import JSONB

revision = "0086"
down_revision = "0085"
branch_labels = depends_on = None


def upgrade():
    op.add_column(
        "task_rules",
        sa.Column(
            "options", JSONB(), nullable=False, server_default=sa.text("'{}'::jsonb")
        ),
    )
    op.add_column(
        "staff_tasks",
        sa.Column("allow_late", sa.Boolean(), nullable=False, server_default=sa.true()),
    )
    op.add_column("staff_tasks", sa.Column("remind_at", sa.DateTime(timezone=True)))
    op.create_index("ix_staff_tasks_remind_at", "staff_tasks", ["remind_at"])


def downgrade():
    op.drop_index("ix_staff_tasks_remind_at", table_name="staff_tasks")
    op.drop_column("staff_tasks", "remind_at")
    op.drop_column("staff_tasks", "allow_late")
    op.drop_column("task_rules", "options")
