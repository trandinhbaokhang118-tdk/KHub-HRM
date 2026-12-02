"""Owner HRM settings scoped by branch and section."""

from alembic import op
import sqlalchemy as sa
from sqlalchemy.dialects import postgresql

revision = "0060"
down_revision = "0059"
branch_labels = depends_on = None


def upgrade():
    op.create_table(
        "owner_hrm_settings",
        sa.Column(
            "branch_id", sa.String(36), sa.ForeignKey("branches.id"), primary_key=True
        ),
        sa.Column("section", sa.String(30), primary_key=True),
        sa.Column("version", sa.Integer(), nullable=False),
        sa.Column("values", postgresql.JSONB(), nullable=False),
    )
    op.execute("GRANT SELECT, INSERT, UPDATE, DELETE ON owner_hrm_settings TO khub_app")


def downgrade():
    op.drop_table("owner_hrm_settings")
