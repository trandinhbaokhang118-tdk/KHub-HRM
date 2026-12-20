"""Carry the completion photo requirement on recurring tasks."""

import sqlalchemy as sa
from alembic import op

revision = "0085"
down_revision = "0084"
branch_labels = None
depends_on = None


def upgrade():
    op.add_column(
        "task_rules",
        sa.Column(
            "require_photo", sa.Boolean(), nullable=False, server_default=sa.false()
        ),
    )


def downgrade():
    op.drop_column("task_rules", "require_photo")
