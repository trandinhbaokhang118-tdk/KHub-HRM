"""Revocable branch display and binding to an attendance attempt."""

from alembic import op
import sqlalchemy as sa

revision = "0091"
down_revision = "0090"
branch_labels = depends_on = None


def upgrade():
    op.add_column("branches", sa.Column("clock_display_hash", sa.String(64)))
    op.add_column("branches", sa.Column("clock_display_until", sa.DateTime(timezone=True)))
    op.add_column("attendance_challenges", sa.Column("display_binding", sa.String(64)))


def downgrade():
    op.drop_column("attendance_challenges", "display_binding")
    op.drop_column("branches", "clock_display_until")
    op.drop_column("branches", "clock_display_hash")
