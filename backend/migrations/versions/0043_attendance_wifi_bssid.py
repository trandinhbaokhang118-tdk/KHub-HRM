"""Store configured access point MAC as unverified branch metadata."""

from alembic import op
import sqlalchemy as sa

revision = "0043"
down_revision = "0042"
branch_labels = depends_on = None


def upgrade():
    op.add_column(
        "branches",
        sa.Column("wifi_bssid", sa.String(17), nullable=False, server_default=""),
    )


def downgrade():
    op.drop_column("branches", "wifi_bssid")
