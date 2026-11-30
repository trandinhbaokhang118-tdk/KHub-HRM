"""Explicit Google account linking and one-use browser-bound OAuth/MFA flows."""

from alembic import op
import sqlalchemy as sa

revision = "0030"
down_revision = "0029"
branch_labels = depends_on = None


def upgrade():
    op.create_table(
        "google_identities",
        sa.Column("subject", sa.String(255), primary_key=True),
        sa.Column(
            "user_id",
            sa.String(36),
            sa.ForeignKey("users.id"),
            nullable=False,
            unique=True,
        ),
        sa.Column("email", sa.String(254), nullable=False),
        sa.Column("linked_at", sa.DateTime(timezone=True), nullable=False),
    )
    op.create_table(
        "google_flows",
        sa.Column("state_hash", sa.String(64), primary_key=True),
        sa.Column("cookie_hash", sa.String(64), nullable=False),
        sa.Column("nonce_hash", sa.String(64), nullable=False),
        sa.Column("encrypted_verifier", sa.LargeBinary(), nullable=False),
        sa.Column("purpose", sa.String(12), nullable=False),
        sa.Column("stage", sa.String(12), nullable=False),
        sa.Column("user_id", sa.String(36), sa.ForeignKey("users.id")),
        sa.Column("session_id", sa.String(36), sa.ForeignKey("auth_sessions.id")),
        sa.Column("expires_at", sa.DateTime(timezone=True), nullable=False),
        sa.CheckConstraint(
            "purpose in ('login','link') AND stage in ('started','mfa','complete')"
        ),
    )
    op.create_index("ix_google_flows_expires_at", "google_flows", ["expires_at"])
    op.add_column("google_flows", sa.Column("subject_verified", sa.String(255)))


def downgrade():
    op.drop_table("google_flows")
    op.drop_table("google_identities")
