"""Delegated operational management without changing account roles."""

from alembic import op
import sqlalchemy as sa

revision = "0006"
down_revision = "0005"
branch_labels = None
depends_on = None


def upgrade():
    op.create_table(
        "branch_managements",
        sa.Column(
            "branch_id", sa.String(36), sa.ForeignKey("branches.id"), primary_key=True
        ),
        sa.Column(
            "user_id", sa.String(36), sa.ForeignKey("users.id"), primary_key=True
        ),
        sa.Column(
            "granted_by", sa.String(36), sa.ForeignKey("users.id"), nullable=False
        ),
        sa.Column("active", sa.Boolean(), nullable=False, server_default=sa.true()),
        sa.Column("version", sa.Integer(), nullable=False, server_default="1"),
        sa.Column(
            "updated_at",
            sa.DateTime(timezone=True),
            nullable=False,
            server_default=sa.func.now(),
        ),
    )
    op.create_index("ix_branch_managements_user_id", "branch_managements", ["user_id"])


def downgrade():
    op.drop_table("branch_managements")
