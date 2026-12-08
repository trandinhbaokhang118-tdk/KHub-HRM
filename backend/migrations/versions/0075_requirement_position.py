"""Add optional catalog position to shift requirements."""

import sqlalchemy as sa
from alembic import op

revision = "0075"
down_revision = "0074"
branch_labels = depends_on = None


def upgrade():
    op.add_column(
        "requirements",
        sa.Column("position_id", sa.String(36), sa.ForeignKey("catalog_entries.id")),
    )
    op.create_index("ix_requirements_position_id", "requirements", ["position_id"])


def downgrade():
    op.drop_index("ix_requirements_position_id", table_name="requirements")
    op.drop_column("requirements", "position_id")
