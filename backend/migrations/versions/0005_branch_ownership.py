"""Explicit three roles and owner scope, preserving existing branch data."""

from alembic import op
import sqlalchemy as sa

revision = "0005"
down_revision = "0004"
branch_labels = None
depends_on = None


def upgrade():
    ambiguous = (
        op.get_bind()
        .execute(
            sa.text(
                "SELECT branch_id FROM users WHERE role='manager' GROUP BY branch_id HAVING count(*) > 1"
            )
        )
        .first()
    )
    if ambiguous:
        raise RuntimeError(
            "Multiple managers in one branch: explicitly select an owner before migrating."
        )
    op.add_column(
        "branches",
        sa.Column("address", sa.String(240), nullable=False, server_default=""),
    )
    op.add_column(
        "branches",
        sa.Column("active", sa.Boolean(), nullable=False, server_default=sa.true()),
    )
    op.execute("ALTER TABLE users DROP CONSTRAINT IF EXISTS users_role_check")
    op.execute("UPDATE users SET role='owner' WHERE role='manager'")
    op.create_check_constraint(
        "users_role_check", "users", "role in ('owner','admin','employee')"
    )
    op.create_table(
        "branch_ownerships",
        sa.Column(
            "branch_id", sa.String(36), sa.ForeignKey("branches.id"), primary_key=True
        ),
        sa.Column("user_id", sa.String(36), sa.ForeignKey("users.id"), nullable=False),
    )
    op.create_index("ix_branch_ownerships_user_id", "branch_ownerships", ["user_id"])
    op.execute(
        "INSERT INTO branch_ownerships(branch_id,user_id) SELECT branch_id,min(id) FROM users WHERE role='owner' GROUP BY branch_id"
    )


def downgrade():
    raise RuntimeError(
        "Restore a verified backup; automatic downgrade would lose ownership scopes."
    )
