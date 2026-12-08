"""Store extra shift settings."""

import sqlalchemy as sa
from alembic import op
from sqlalchemy.dialects.postgresql import JSONB

revision = "0077"
down_revision = "0076"
branch_labels = depends_on = None


def upgrade():
    op.add_column(
        "shifts",
        sa.Column(
            "settings", JSONB(), nullable=False, server_default=sa.text("'{}'::jsonb")
        ),
    )


def downgrade():
    op.drop_column("shifts", "settings")
