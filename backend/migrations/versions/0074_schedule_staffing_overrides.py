"""Keep added staffing requirements scoped to a schedule revision."""

import sqlalchemy as sa
from alembic import op
from sqlalchemy.dialects.postgresql import JSONB

revision = "0074"
down_revision = "0073"
branch_labels = depends_on = None


def upgrade():
    op.add_column(
        "schedules",
        sa.Column(
            "staffing_overrides",
            JSONB(),
            nullable=False,
            server_default=sa.text("'{}'::jsonb"),
        ),
    )


def downgrade():
    op.drop_column("schedules", "staffing_overrides")
