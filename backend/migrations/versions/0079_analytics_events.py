"""Signal committed changes to platform analytics."""

from alembic import op

revision = "0079"
down_revision = "0078"
branch_labels = depends_on = None

TABLES = {
    "platform_service_receipts": ("receipts", "amount_vnd, received_at"),
    "subscription_orders": (
        "sepay",
        "status, paid_at, amount_vnd, environment, provider_transaction_id",
    ),
    "users": ("accounts", "role, active"),
}


def upgrade():
    op.execute("""
        CREATE FUNCTION signal_admin_analytics() RETURNS trigger LANGUAGE plpgsql AS $$
        BEGIN
            PERFORM pg_notify('khub_analytics', TG_ARGV[0]);
            RETURN NULL;
        END;
        $$
    """)
    for table, (topic, columns) in TABLES.items():
        op.execute(f"""
            CREATE TRIGGER analytics_changed AFTER INSERT OR DELETE OR UPDATE OF {columns}
            ON {table} FOR EACH STATEMENT EXECUTE FUNCTION signal_admin_analytics('{topic}')
        """)


def downgrade():
    for table in TABLES:
        op.execute(f"DROP TRIGGER analytics_changed ON {table}")
    op.execute("DROP FUNCTION signal_admin_analytics()")
