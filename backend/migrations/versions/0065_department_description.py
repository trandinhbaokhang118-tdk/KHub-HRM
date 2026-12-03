"""Persist department descriptions without changing existing department status."""

from alembic import op
import sqlalchemy as sa

revision = "0065"
down_revision = "0064"
branch_labels = depends_on = None


def upgrade():
    op.add_column(
        "departments",
        sa.Column("description", sa.Text(), nullable=False, server_default=""),
    )


def downgrade():
    op.drop_column("departments", "description")
