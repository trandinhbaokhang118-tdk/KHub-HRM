"""Transactional employee invitation email outbox."""

from alembic import op
import sqlalchemy as sa

revision = "0037"
down_revision = "0036"
branch_labels = depends_on = None


def upgrade():
    op.create_table(
        "employee_emails",
        sa.Column("id", sa.String(36), primary_key=True),
        sa.Column(
            "branch_id", sa.String(36), sa.ForeignKey("branches.id"), nullable=False
        ),
        sa.Column(
            "employee_id", sa.String(36), sa.ForeignKey("employees.id"), nullable=False
        ),
        sa.Column(
            "invitation_id",
            sa.String(36),
            sa.ForeignKey("account_invitations.id"),
            nullable=False,
            unique=True,
        ),
        sa.Column("recipient", sa.String(120), nullable=False),
        sa.Column("payload", sa.Text(), nullable=True),
        sa.Column("status", sa.String(16), nullable=False),
        sa.Column("attempts", sa.Integer(), nullable=False),
        sa.Column("next_attempt_at", sa.DateTime(timezone=True), nullable=False),
        sa.Column("created_at", sa.DateTime(timezone=True), nullable=False),
        sa.Column("sent_at", sa.DateTime(timezone=True), nullable=True),
        sa.Column("error_code", sa.String(40), nullable=False),
    )
    for name in ("branch_id", "employee_id", "status"):
        op.create_index(f"ix_employee_emails_{name}", "employee_emails", [name])


def downgrade():
    op.drop_table("employee_emails")
