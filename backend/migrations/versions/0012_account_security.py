"""Encrypted TOTP secrets, replay counters and one-use password recovery."""

from alembic import op
import sqlalchemy as sa
from sqlalchemy.dialects.postgresql import JSONB

revision = "0012"
down_revision = "0011"
branch_labels = None
depends_on = None


def upgrade():
    op.add_column("users", sa.Column("mfa_secret", sa.Text))
    op.add_column("users", sa.Column("mfa_pending", sa.Text))
    op.add_column("users", sa.Column("mfa_pending_until", sa.DateTime(timezone=True)))
    op.add_column(
        "users",
        sa.Column("mfa_counter", sa.Integer, nullable=False, server_default="-1"),
    )
    op.add_column(
        "users",
        sa.Column("mfa_recovery_hashes", JSONB, nullable=False, server_default="[]"),
    )
    op.add_column(
        "auth_sessions",
        sa.Column(
            "mfa_verified", sa.Boolean, nullable=False, server_default=sa.false()
        ),
    )
    op.create_table(
        "password_recoveries",
        sa.Column("id", sa.String(36), primary_key=True),
        sa.Column("user_id", sa.String(36), sa.ForeignKey("users.id"), nullable=False),
        sa.Column(
            "branch_id", sa.String(36), sa.ForeignKey("branches.id"), nullable=False
        ),
        sa.Column(
            "issued_by", sa.String(36), sa.ForeignKey("users.id"), nullable=False
        ),
        sa.Column("token_hash", sa.String(64), nullable=False, unique=True),
        sa.Column("expires_at", sa.DateTime(timezone=True), nullable=False),
        sa.Column("consumed_at", sa.DateTime(timezone=True)),
    )
    op.create_index(
        "ix_password_recoveries_user_id", "password_recoveries", ["user_id"]
    )


def downgrade():
    op.drop_table("password_recoveries")
    op.drop_column("auth_sessions", "mfa_verified")
    for name in [
        "mfa_secret",
        "mfa_pending",
        "mfa_pending_until",
        "mfa_counter",
        "mfa_recovery_hashes",
    ]:
        op.drop_column("users", name)
