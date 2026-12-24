"""Separate workplace principals under one login."""

from alembic import op
import sqlalchemy as sa

revision = "0096"
down_revision = "0095"
branch_labels = depends_on = None


def upgrade():
    op.add_column(
        "users", sa.Column("account_id", sa.String(36), sa.ForeignKey("users.id"))
    )
    op.create_unique_constraint(
        "uq_workplace_profile", "users", ["account_id", "branch_id"]
    )
    op.create_check_constraint(
        "ck_workplace_profile",
        "users",
        "account_id IS NULL OR (account_id <> id AND role <> 'admin')",
    )
    op.create_index(
        "uq_workplace_owner",
        "users",
        ["account_id"],
        unique=True,
        postgresql_where=sa.text("account_id IS NOT NULL AND role = 'owner'"),
    )


def downgrade():
    if op.get_bind().scalar(
        sa.text("SELECT EXISTS (SELECT FROM users WHERE account_id IS NOT NULL)")
    ):
        raise RuntimeError(
            "Resolve linked profiles before removing their login associations."
        )
    op.drop_index("uq_workplace_owner", table_name="users")
    op.drop_constraint("ck_workplace_profile", "users")
    op.drop_constraint("uq_workplace_profile", "users")
    op.drop_column("users", "account_id")
