"""Persist the photo requirements copied to each task."""

import sqlalchemy as sa
from alembic import op

revision = "0087"
down_revision = "0086"
branch_labels = depends_on = None


def upgrade():
    for table in ("task_rules", "staff_tasks"):
        op.add_column(
            table,
            sa.Column("min_photos", sa.Integer(), nullable=False, server_default="1"),
        )
        op.add_column(
            table,
            sa.Column(
                "camera_only", sa.Boolean(), nullable=False, server_default=sa.false()
            ),
        )
        op.create_check_constraint(
            f"ck_{table}_min_photos", table, "min_photos BETWEEN 1 AND 10"
        )


def downgrade():
    for table in ("task_rules", "staff_tasks"):
        op.drop_constraint(f"ck_{table}_min_photos", table, type_="check")
        op.drop_column(table, "camera_only")
        op.drop_column(table, "min_photos")
