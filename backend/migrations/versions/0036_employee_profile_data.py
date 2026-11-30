"""Structured employee import/profile data, existing records preserved."""

from alembic import op
import sqlalchemy as sa
from sqlalchemy.dialects.postgresql import JSONB

revision = "0036"
down_revision = "0035"
branch_labels = depends_on = None


def upgrade():
    op.add_column(
        "employees",
        sa.Column(
            "profile_data",
            JSONB(),
            nullable=False,
            server_default=sa.text("'{}'::jsonb"),
        ),
    )


def downgrade():
    op.drop_column("employees", "profile_data")
