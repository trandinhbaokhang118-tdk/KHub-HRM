"""Latest in-shift verification only, never a coordinate trail."""

import sqlalchemy as sa
from alembic import op
from sqlalchemy.dialects.postgresql import JSONB

revision = "0093"
down_revision = "0092"
branch_labels = depends_on = None


def upgrade():
    op.create_table(
        "shift_presence",
        sa.Column(
            "session_id",
            sa.String(36),
            sa.ForeignKey("attendance_sessions.id"),
            primary_key=True,
        ),
        sa.Column("data", JSONB(), nullable=False),
    )


def downgrade():
    op.drop_table("shift_presence")
