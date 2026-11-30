"""Structured branch address and informational Wi-Fi setup, no attendance proof."""

from alembic import op
import sqlalchemy as sa

revision = "0018"
down_revision = "0017"
branch_labels = None
depends_on = None


def upgrade():
    for name, length in [
        ("province", 80),
        ("ward", 80),
        ("address_detail", 160),
        ("wifi_ssid", 32),
    ]:
        op.add_column(
            "branches",
            sa.Column(name, sa.String(length), nullable=False, server_default=""),
        )


def downgrade():
    for name in ["wifi_ssid", "address_detail", "ward", "province"]:
        op.drop_column("branches", name)
