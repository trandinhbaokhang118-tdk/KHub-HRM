"""Private device registrations, durable deliveries and unique shift reminders."""

from alembic import op
import sqlalchemy as sa

revision = "0047"
down_revision = "0046"
branch_labels = depends_on = None


def upgrade():
    op.add_column(
        "notifications", sa.Column("event_key", sa.String(200), nullable=True)
    )
    op.create_unique_constraint(
        "uq_notification_event_key", "notifications", ["event_key"]
    )
    op.create_table(
        "push_devices",
        sa.Column("id", sa.String(36), primary_key=True),
        sa.Column("user_id", sa.String(36), sa.ForeignKey("users.id"), nullable=False),
        sa.Column(
            "session_id",
            sa.String(36),
            sa.ForeignKey("auth_sessions.id"),
            nullable=False,
        ),
        sa.Column("platform", sa.String(10), nullable=False),
        sa.Column("token_hash", sa.String(64), nullable=False, unique=True),
        sa.Column("token_cipher", sa.Text(), nullable=False),
        sa.Column("active", sa.Boolean(), nullable=False),
        sa.Column("created_at", sa.DateTime(timezone=True), nullable=False),
        sa.CheckConstraint("platform in ('android','ios')"),
    )
    op.create_index("ix_push_devices_user_id", "push_devices", ["user_id"])
    op.create_table(
        "push_deliveries",
        sa.Column("id", sa.String(36), primary_key=True),
        sa.Column(
            "notification_id",
            sa.String(36),
            sa.ForeignKey("notifications.id"),
            nullable=False,
        ),
        sa.Column(
            "device_id", sa.String(36), sa.ForeignKey("push_devices.id"), nullable=False
        ),
        sa.Column("attempts", sa.Integer(), nullable=False),
        sa.Column("status", sa.String(20), nullable=False),
        sa.Column("next_attempt_at", sa.DateTime(timezone=True), nullable=False),
        sa.Column("error_code", sa.String(40), nullable=False),
        sa.UniqueConstraint("notification_id", "device_id"),
    )


def downgrade():
    raise RuntimeError("Preserve notification history; use a forward migration.")
