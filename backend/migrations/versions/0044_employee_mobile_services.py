"""Private staff conversations and employee service requests."""

from alembic import op
import sqlalchemy as sa
from sqlalchemy.dialects.postgresql import JSONB

revision = "0044"
down_revision = "0043"
branch_labels = depends_on = None


def upgrade():
    op.create_table(
        "staff_conversations",
        sa.Column("id", sa.String(36), primary_key=True),
        sa.Column(
            "branch_id", sa.String(36), sa.ForeignKey("branches.id"), nullable=False
        ),
        sa.Column("title", sa.String(120), nullable=False),
        sa.Column("members", JSONB, nullable=False),
        sa.Column("direct_key", sa.String(80)),
        sa.Column(
            "created_by", sa.String(36), sa.ForeignKey("users.id"), nullable=False
        ),
        sa.Column("created_at", sa.DateTime(timezone=True), nullable=False),
        sa.UniqueConstraint("branch_id", "direct_key"),
    )
    op.create_index(
        "ix_staff_conversations_branch_id", "staff_conversations", ["branch_id"]
    )
    op.create_table(
        "staff_messages",
        sa.Column("id", sa.String(36), primary_key=True),
        sa.Column(
            "conversation_id",
            sa.String(36),
            sa.ForeignKey("staff_conversations.id"),
            nullable=False,
        ),
        sa.Column(
            "sender_id", sa.String(36), sa.ForeignKey("users.id"), nullable=False
        ),
        sa.Column("body", sa.String(2000), nullable=False),
        sa.Column("client_key", sa.String(80), nullable=False),
        sa.Column("created_at", sa.DateTime(timezone=True), nullable=False),
        sa.UniqueConstraint("sender_id", "client_key"),
    )
    op.create_index(
        "ix_staff_messages_conversation_id", "staff_messages", ["conversation_id"]
    )
    op.create_table(
        "staff_service_requests",
        sa.Column("id", sa.String(36), primary_key=True),
        sa.Column(
            "branch_id", sa.String(36), sa.ForeignKey("branches.id"), nullable=False
        ),
        sa.Column("user_id", sa.String(36), sa.ForeignKey("users.id"), nullable=False),
        sa.Column("kind", sa.String(24), nullable=False),
        sa.Column("amount_vnd", sa.BigInteger),
        sa.Column("reason", sa.String(1000), nullable=False),
        sa.Column("status", sa.String(16), nullable=False),
        sa.Column("decision_reason", sa.String(1000), nullable=False),
        sa.Column("decided_by", sa.String(36), sa.ForeignKey("users.id")),
        sa.Column("version", sa.Integer, nullable=False),
        sa.Column("client_key", sa.String(80), nullable=False),
        sa.Column("created_at", sa.DateTime(timezone=True), nullable=False),
        sa.UniqueConstraint("user_id", "client_key"),
        sa.CheckConstraint("kind in ('advance','salary_review','feedback')"),
        sa.CheckConstraint("status in ('pending','approved','rejected','cancelled')"),
        sa.CheckConstraint("amount_vnd IS NULL OR amount_vnd > 0"),
    )
    for col in ("branch_id", "user_id"):
        op.create_index(
            "ix_staff_service_requests_" + col, "staff_service_requests", [col]
        )


def downgrade():
    raise RuntimeError("Preserve message and request history; use a forward migration.")
