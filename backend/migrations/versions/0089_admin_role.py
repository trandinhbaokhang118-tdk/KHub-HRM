"""Allow reverting platform promotions to their actual original role."""

import sqlalchemy as sa
from alembic import op

revision = "0089"
down_revision = "0088"
branch_labels = depends_on = None


def upgrade():
    op.add_column("users", sa.Column("previous_role", sa.String(20)))
    op.create_check_constraint(
        "ck_users_previous_role",
        "users",
        "previous_role IS NULL OR (role = 'admin' AND previous_role IN ('employee','owner'))",
    )


def downgrade():
    if op.get_bind().scalar(
        sa.text("SELECT EXISTS(SELECT FROM users WHERE previous_role IS NOT NULL)")
    ):
        raise RuntimeError("Restore promoted accounts before downgrading")
    op.drop_constraint("ck_users_previous_role", "users", type_="check")
    op.drop_column("users", "previous_role")
