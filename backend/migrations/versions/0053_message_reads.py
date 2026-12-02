"""Per-recipient message read receipts."""

from alembic import op
import sqlalchemy as sa

revision = "0053"
down_revision = "0052"
branch_labels = depends_on = None


def upgrade():
    op.add_column(
        "notifications",
        sa.Column(
            "source_message_id",
            sa.String(36),
            sa.ForeignKey("staff_messages.id"),
            nullable=True,
        ),
    )
    op.create_index(
        "ix_notifications_source_message_id", "notifications", ["source_message_id"]
    )
    op.create_table(
        "staff_message_reads",
        sa.Column(
            "user_id", sa.String(36), sa.ForeignKey("users.id"), primary_key=True
        ),
        sa.Column(
            "message_id",
            sa.String(36),
            sa.ForeignKey("staff_messages.id"),
            primary_key=True,
        ),
    )
    op.execute(
        "DO $$ BEGIN IF EXISTS(SELECT 1 FROM pg_roles WHERE rolname='khub_app') THEN GRANT SELECT,INSERT ON staff_message_reads TO khub_app; GRANT SELECT,INSERT,UPDATE(source_message_id) ON notifications TO khub_app; END IF; END $$;"
    )


def downgrade():
    op.drop_index("ix_notifications_source_message_id", table_name="notifications")
    op.drop_column("notifications", "source_message_id")
    op.drop_table("staff_message_reads")
