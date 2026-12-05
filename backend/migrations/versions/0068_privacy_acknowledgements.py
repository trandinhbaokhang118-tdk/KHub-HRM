"""Minimal policy acknowledgement receipts without emails, IPs or form contents."""

from alembic import op
import sqlalchemy as sa

revision = "0068"
down_revision = "0067"
branch_labels = depends_on = None


def upgrade():
    op.create_table(
        "privacy_acknowledgements",
        sa.Column("id", sa.String(36), primary_key=True),
        sa.Column("policy_version", sa.String(32), nullable=False),
        sa.Column("purpose", sa.String(32), nullable=False),
        sa.Column("created_at", sa.DateTime(timezone=True), nullable=False),
    )


def downgrade():
    op.drop_table("privacy_acknowledgements")
