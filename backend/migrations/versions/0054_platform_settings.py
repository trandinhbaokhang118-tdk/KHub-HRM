"""Versioned platform settings and immutable operation history."""

from alembic import op
import sqlalchemy as sa
from sqlalchemy.dialects import postgresql

revision = "0054"
down_revision = "0053"
branch_labels = depends_on = None


def upgrade():
    op.create_table(
        "platform_settings",
        sa.Column("id", sa.Integer, primary_key=True),
        sa.Column("version", sa.Integer, nullable=False),
        sa.Column("data", postgresql.JSONB, nullable=False),
        sa.Column("updated_at", sa.DateTime(timezone=True), nullable=False),
        sa.CheckConstraint("id = 1 AND version >= 1"),
    )
    op.create_table(
        "platform_settings_changes",
        sa.Column("id", sa.String(36), primary_key=True),
        sa.Column("version", sa.Integer, nullable=False, unique=True),
        sa.Column("actor_id", sa.String(36), sa.ForeignKey("users.id"), nullable=False),
        sa.Column("reason", sa.String(500), nullable=False),
        sa.Column("changed_fields", postgresql.JSONB, nullable=False),
        sa.Column("created_at", sa.DateTime(timezone=True), nullable=False),
    )
    op.execute(
        "DO $$ BEGIN IF EXISTS(SELECT 1 FROM pg_roles WHERE rolname='khub_app') THEN GRANT SELECT,INSERT,UPDATE ON platform_settings TO khub_app; GRANT SELECT,INSERT ON platform_settings_changes TO khub_app; END IF; END $$;"
    )


def downgrade():
    op.drop_table("platform_settings_changes")
    op.drop_table("platform_settings")
