"""Weekly registration policy and private manual attendance evidence."""

from alembic import op
import sqlalchemy as sa
from sqlalchemy.dialects.postgresql import JSONB

revision = "0039"
down_revision = "0038"
branch_labels = depends_on = None


def upgrade():
    op.add_column(
        "work_corrections",
        sa.Column(
            "details", JSONB(), nullable=False, server_default=sa.text("'{}'::jsonb")
        ),
    )
    op.create_table(
        "registration_policies",
        sa.Column(
            "branch_id", sa.String(36), sa.ForeignKey("branches.id"), primary_key=True
        ),
        sa.Column("settings", JSONB(), nullable=False),
        sa.Column("version", sa.Integer(), nullable=False),
    )
    op.create_table(
        "registration_reviews",
        sa.Column(
            "period_id", sa.String(36), sa.ForeignKey("periods.id"), primary_key=True
        ),
        sa.Column("actor_id", sa.String(36), sa.ForeignKey("users.id"), nullable=True),
        sa.Column("snapshot", JSONB(), nullable=False),
        sa.Column("created_at", sa.DateTime(timezone=True), nullable=False),
    )


def downgrade():
    op.drop_table("registration_reviews")
    op.drop_table("registration_policies")
    op.drop_column("work_corrections", "details")
