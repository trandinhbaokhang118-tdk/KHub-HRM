"""Enforce append-only platform operation history independently of role grants."""

from alembic import op

revision = "0056"
down_revision = "0055"
branch_labels = depends_on = None


def upgrade():
    op.execute("""CREATE FUNCTION reject_platform_history_mutation() RETURNS trigger
    LANGUAGE plpgsql AS $$ BEGIN
      RAISE EXCEPTION 'Platform operation history is append-only' USING ERRCODE = '23514';
    END $$""")
    for table in ("account_status_changes", "platform_settings_changes"):
        op.execute(
            f"CREATE TRIGGER immutable_platform_history BEFORE UPDATE OR DELETE ON {table} FOR EACH ROW EXECUTE FUNCTION reject_platform_history_mutation()"
        )


def downgrade():
    for table in ("account_status_changes", "platform_settings_changes"):
        op.execute(f"DROP TRIGGER immutable_platform_history ON {table}")
    op.execute("DROP FUNCTION reject_platform_history_mutation()")
