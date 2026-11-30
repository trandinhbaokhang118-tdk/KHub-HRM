"""Task priority, required photo and completion notifications."""

from alembic import op
import sqlalchemy as sa

revision = "0040"
down_revision = "0039"
branch_labels = depends_on = None


def upgrade():
    op.add_column(
        "staff_tasks",
        sa.Column("priority", sa.String(10), nullable=False, server_default="medium"),
    )
    op.add_column(
        "staff_tasks",
        sa.Column(
            "require_photo", sa.Boolean(), nullable=False, server_default=sa.false()
        ),
    )
    op.add_column(
        "staff_tasks",
        sa.Column(
            "notify_completion", sa.Boolean(), nullable=False, server_default=sa.true()
        ),
    )
    op.create_check_constraint(
        "ck_task_priority", "staff_tasks", "priority in ('low','medium','high')"
    )


def downgrade():
    op.drop_constraint("ck_task_priority", "staff_tasks", type_="check")
    for field in ("priority", "require_photo", "notify_completion"):
        op.drop_column("staff_tasks", field)
