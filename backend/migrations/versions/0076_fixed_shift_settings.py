"""Store fixed-shift settings."""

from alembic import op
import sqlalchemy as sa
from sqlalchemy.dialects import postgresql

revision = "0076"
down_revision = "0075"
branch_labels = depends_on = None


def upgrade():
    op.add_column(
        "shift_templates",
        sa.Column(
            "settings",
            postgresql.JSONB(),
            nullable=False,
            server_default=sa.text("'{}'::jsonb"),
        ),
    )


def downgrade():
    op.drop_column("shift_templates", "settings")
