"""Versioned platform account controls and immutable status audit."""

from alembic import op
import sqlalchemy as sa

revision = "0055"
down_revision = "0054"
branch_labels = depends_on = None


def upgrade():
    op.add_column(
        "users",
        sa.Column("admin_version", sa.Integer(), nullable=False, server_default="1"),
    )
    op.create_check_constraint("ck_users_admin_version", "users", "admin_version >= 1")
    op.create_table(
        "account_status_changes",
        sa.Column("id", sa.String(36), primary_key=True),
        sa.Column("user_id", sa.String(36), sa.ForeignKey("users.id"), nullable=False),
        sa.Column("actor_id", sa.String(36), sa.ForeignKey("users.id"), nullable=False),
        sa.Column("active", sa.Boolean(), nullable=False),
        sa.Column("version", sa.Integer(), nullable=False),
        sa.Column("reason", sa.Text(), nullable=False),
        sa.Column("created_at", sa.DateTime(timezone=True), nullable=False),
        sa.UniqueConstraint("user_id", "version"),
        sa.CheckConstraint("version >= 2 AND length(reason) BETWEEN 5 AND 300"),
    )
    op.create_index(
        "ix_account_status_changes_user_id", "account_status_changes", ["user_id"]
    )
    op.execute(
        "DO $$ BEGIN IF EXISTS(SELECT 1 FROM pg_roles WHERE rolname='khub_app') THEN GRANT SELECT,INSERT ON account_status_changes TO khub_app; GRANT UPDATE(admin_version) ON users TO khub_app; END IF; END $$;"
    )


def downgrade():
    op.drop_table("account_status_changes")
    op.drop_constraint("ck_users_admin_version", "users", type_="check")
    op.drop_column("users", "admin_version")
