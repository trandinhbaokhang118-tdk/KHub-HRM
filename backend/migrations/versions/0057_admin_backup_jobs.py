"""Durable local backup job metadata and append-only state events."""

from alembic import op
import sqlalchemy as sa

revision = "0057"
down_revision = "0056"
branch_labels = depends_on = None


def upgrade():
    op.create_table(
        "admin_backup_jobs",
        sa.Column("id", sa.String(36), primary_key=True),
        sa.Column("actor_id", sa.String(36), sa.ForeignKey("users.id"), nullable=False),
        sa.Column(
            "session_id",
            sa.String(36),
            sa.ForeignKey("auth_sessions.id"),
            nullable=False,
        ),
        sa.Column("status", sa.String(20), nullable=False),
        sa.Column("reason", sa.Text, nullable=False),
        sa.Column("created_at", sa.DateTime(timezone=True), nullable=False),
        sa.Column("finished_at", sa.DateTime(timezone=True)),
        sa.Column("size_bytes", sa.Integer),
        sa.Column("checksum", sa.String(64)),
        sa.Column("archive_checked", sa.Boolean, nullable=False),
        sa.Column("error_code", sa.String(40)),
        sa.CheckConstraint("status IN ('queued','running','succeeded','failed')"),
        sa.CheckConstraint("length(reason) BETWEEN 10 AND 300"),
    )
    op.execute(
        "CREATE UNIQUE INDEX only_one_active_admin_backup ON admin_backup_jobs ((1)) WHERE status IN ('queued','running')"
    )
    op.create_table(
        "admin_backup_events",
        sa.Column("id", sa.String(36), primary_key=True),
        sa.Column(
            "job_id",
            sa.String(36),
            sa.ForeignKey("admin_backup_jobs.id"),
            nullable=False,
        ),
        sa.Column("state", sa.String(20), nullable=False),
        sa.Column("created_at", sa.DateTime(timezone=True), nullable=False),
    )
    op.execute(
        "CREATE TRIGGER immutable_platform_history BEFORE UPDATE OR DELETE ON admin_backup_events FOR EACH ROW EXECUTE FUNCTION reject_platform_history_mutation()"
    )
    op.execute(
        "DO $$ BEGIN IF EXISTS(SELECT 1 FROM pg_roles WHERE rolname='khub_app') THEN GRANT SELECT,INSERT,UPDATE ON admin_backup_jobs TO khub_app; GRANT SELECT,INSERT ON admin_backup_events TO khub_app; END IF; END $$"
    )


def downgrade():
    op.drop_table("admin_backup_events")
    op.drop_table("admin_backup_jobs")
