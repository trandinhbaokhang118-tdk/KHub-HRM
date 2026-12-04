"""Private chat attachments, polls and reminders."""

from alembic import op
import sqlalchemy as sa
from sqlalchemy.dialects.postgresql import JSONB

revision = "0066"
down_revision = "0065"
branch_labels = None
depends_on = None


def upgrade():
    op.add_column(
        "staff_messages",
        sa.Column("kind", sa.String(16), nullable=False, server_default="text"),
    )
    op.add_column(
        "staff_messages",
        sa.Column("payload", JSONB(), nullable=False, server_default="{}"),
    )
    op.add_column(
        "staff_messages", sa.Column("file_data", sa.LargeBinary(), nullable=True)
    )
    op.add_column(
        "staff_messages",
        sa.Column(
            "reminder_sent", sa.Boolean(), nullable=False, server_default="false"
        ),
    )
    op.create_check_constraint(
        "ck_staff_message_kind",
        "staff_messages",
        "kind in ('text','image','document','poll','reminder')",
    )


def downgrade():
    op.drop_constraint("ck_staff_message_kind", "staff_messages", type_="check")
    for name in ["reminder_sent", "file_data", "payload", "kind"]:
        op.drop_column("staff_messages", name)
