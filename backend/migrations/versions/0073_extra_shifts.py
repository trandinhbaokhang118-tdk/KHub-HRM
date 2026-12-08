"""Mark shifts created from the extra shift row."""

import sqlalchemy as sa
from alembic import op

revision = "0073"
down_revision = "0072"
branch_labels = depends_on = None


def upgrade():
    op.add_column(
        "shifts",
        sa.Column("is_extra", sa.Boolean(), nullable=False, server_default=sa.false()),
    )


def downgrade():
    op.drop_column("shifts", "is_extra")
