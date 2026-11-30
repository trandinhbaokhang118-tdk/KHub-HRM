"""Keep the identity-support reason without logging credentials."""

from alembic import op
import sqlalchemy as sa

revision = "0013"
down_revision = "0012"
branch_labels = None
depends_on = None


def upgrade():
    op.add_column(
        "password_recoveries",
        sa.Column("reason", sa.String(200), nullable=False, server_default=""),
    )


def downgrade():
    op.drop_column("password_recoveries", "reason")
