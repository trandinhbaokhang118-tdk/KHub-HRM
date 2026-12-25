"""Retire facial attendance without modifying historical policy versions."""

from alembic import op

revision = "0102"
down_revision = "0101"
branch_labels = None
depends_on = None


def upgrade():
    op.execute("LOCK TABLE attendance_policies IN SHARE ROW EXCLUSIVE MODE")
    op.execute("""
        INSERT INTO attendance_policies
            (id, branch_id, version, config, actor_id, reason, created_at)
        SELECT gen_random_uuid()::text, branch_id, version + 1,
               jsonb_set(config, '{require_face}', 'false'::jsonb), actor_id,
               'Migration 0102: ngừng chấm công khuôn mặt, giữ cấu hình khác của phiên bản trước.',
               now()
        FROM (
            SELECT DISTINCT ON (branch_id) branch_id, version, config, actor_id
            FROM attendance_policies
            ORDER BY branch_id, version DESC
        ) latest
        WHERE config->>'require_face' = 'true'
    """)


def downgrade():
    # Never re-enable biometric processing on rollback.
    pass
