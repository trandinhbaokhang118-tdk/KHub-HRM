"""Pending owner email verification, separate from active accounts."""

from alembic import op
import sqlalchemy as sa
from sqlalchemy.dialects import postgresql

revision = "0062"
down_revision = "0061"
branch_labels = depends_on = None


def upgrade():
    op.create_table(
        "owner_email_verifications",
        sa.Column("id", sa.String(36), primary_key=True),
        sa.Column("email", sa.String(120), nullable=False, unique=True),
        sa.Column("challenge_hash", sa.String(64), nullable=False, unique=True),
        sa.Column("code_hash", sa.String(64), nullable=False),
        sa.Column("password_hash", sa.Text(), nullable=False),
        sa.Column("profile", postgresql.JSONB(), nullable=False),
        sa.Column("expires_at", sa.DateTime(timezone=True), nullable=False),
        sa.Column("sent_at", sa.DateTime(timezone=True), nullable=False),
        sa.Column("started_at", sa.DateTime(timezone=True), nullable=False),
        sa.Column("attempts", sa.Integer(), nullable=False),
        sa.Column("sends", sa.Integer(), nullable=False),
        sa.Column("consumed_at", sa.DateTime(timezone=True)),
    )
    op.execute(
        "GRANT SELECT, INSERT, UPDATE, DELETE ON owner_email_verifications TO khub_app"
    )


def downgrade():
    op.drop_table("owner_email_verifications")
