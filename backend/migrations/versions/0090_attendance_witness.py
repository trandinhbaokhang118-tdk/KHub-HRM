"""On-site confirmation for individual attendance challenges."""

from alembic import op
import sqlalchemy as sa

revision = "0090"
down_revision = "0089"
branch_labels = depends_on = None


def upgrade():
    op.add_column("attendance_challenges", sa.Column("presence_code", sa.String(8)))
    op.add_column("attendance_challenges", sa.Column("witness_id", sa.String(36), sa.ForeignKey("users.id")))
    op.add_column("attendance_challenges", sa.Column("witnessed_at", sa.DateTime(timezone=True)))


def downgrade():
    op.drop_column("attendance_challenges", "witnessed_at")
    op.drop_column("attendance_challenges", "witness_id")
    op.drop_column("attendance_challenges", "presence_code")
