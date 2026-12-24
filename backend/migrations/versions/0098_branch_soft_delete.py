"""Retain history for branches removed from the catalog."""

from alembic import op
import sqlalchemy as sa

revision = "0098"
down_revision = "0097"
branch_labels = depends_on = None


def upgrade():
    op.add_column("branches", sa.Column("deleted_at", sa.DateTime(timezone=True)))
    op.create_check_constraint(
        "ck_branch_deleted_inactive", "branches", "deleted_at IS NULL OR NOT active"
    )


def downgrade():
    if op.get_bind().scalar(sa.text("SELECT EXISTS (SELECT 1 FROM branches WHERE deleted_at IS NOT NULL)")):
        raise RuntimeError("Restore deleted branch metadata before downgrading.")
    op.drop_constraint("ck_branch_deleted_inactive", "branches", type_="check")
    op.drop_column("branches", "deleted_at")
