"""Protect general administration audit records from mutation."""

from alembic import op

revision = "0059"
down_revision = "0058"
branch_labels = depends_on = None


def upgrade():
    op.execute(
        "CREATE TRIGGER immutable_platform_history BEFORE UPDATE OR DELETE ON audit "
        "FOR EACH ROW EXECUTE FUNCTION reject_platform_history_mutation()"
    )


def downgrade():
    op.execute("DROP TRIGGER immutable_platform_history ON audit")
