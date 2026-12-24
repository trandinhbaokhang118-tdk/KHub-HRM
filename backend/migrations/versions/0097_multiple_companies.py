"""Allow multiple owner profiles under one login."""

from alembic import op
import sqlalchemy as sa

revision = "0097"
down_revision = "0096"
branch_labels = depends_on = None


def upgrade():
    op.drop_index("uq_workplace_owner", table_name="users")


def downgrade():
    if op.get_bind().scalar(
        sa.text(
            "SELECT EXISTS (SELECT account_id FROM users "
            "WHERE account_id IS NOT NULL AND role = 'owner' "
            "GROUP BY account_id HAVING count(*) > 1)"
        )
    ):
        raise RuntimeError("Cannot restore the owner limit with multiple companies.")
    op.create_index(
        "uq_workplace_owner",
        "users",
        ["account_id"],
        unique=True,
        postgresql_where=sa.text("account_id IS NOT NULL AND role = 'owner'"),
    )
