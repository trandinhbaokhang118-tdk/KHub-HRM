"""Persist owner personal profiles independently of employee/payroll records."""

from alembic import op
import sqlalchemy as sa
from sqlalchemy.dialects.postgresql import JSONB

revision = "0051"
down_revision = "0050"
branch_labels = depends_on = None


def upgrade():
    op.create_table(
        "account_profiles",
        sa.Column(
            "user_id", sa.String(36), sa.ForeignKey("users.id"), primary_key=True
        ),
        sa.Column("data", JSONB, nullable=False),
        sa.Column("version", sa.Integer(), nullable=False),
        sa.CheckConstraint("version >= 1"),
    )
    op.execute(
        """DO $$ BEGIN IF EXISTS (SELECT 1 FROM pg_roles WHERE rolname='khub_app') THEN GRANT SELECT, INSERT, UPDATE ON account_profiles TO khub_app; END IF; END $$;"""
    )


def downgrade():
    op.drop_table("account_profiles")
