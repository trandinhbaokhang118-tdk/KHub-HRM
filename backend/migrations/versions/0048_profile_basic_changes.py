"""Store structured proposals for changes to basic employee information."""

import sqlalchemy as sa
from alembic import op
from sqlalchemy.dialects import postgresql

revision = "0048"
down_revision = "0047"
branch_labels = depends_on = None


def upgrade():
    op.add_column(
        "profile_requests",
        sa.Column("basic_changes", postgresql.JSONB(), nullable=True),
    )


def downgrade():
    op.drop_column("profile_requests", "basic_changes")
