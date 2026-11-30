"""Preserve the reason for withdrawing a payroll delivery."""
from alembic import op
import sqlalchemy as sa

revision = "0042"
down_revision = "0041"
branch_labels = depends_on = None


def upgrade():
    op.add_column("payroll_deliveries", sa.Column("cancel_reason", sa.String(500), nullable=False, server_default=""))


def downgrade():
    raise RuntimeError("Delivery history must be retained; use a forward migration.")
