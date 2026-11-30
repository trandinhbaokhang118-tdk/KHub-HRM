"""Retain publication inputs for audit and repeatable validation."""

from alembic import op
from sqlalchemy import Column
from sqlalchemy.dialects.postgresql import JSONB

revision = "0002"
down_revision = "0001"
branch_labels = None
depends_on = None


def upgrade():
    op.add_column("schedules", Column("publication_snapshot", JSONB, nullable=True))


def downgrade():
    op.drop_column("schedules", "publication_snapshot")
