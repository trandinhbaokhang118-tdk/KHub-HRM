"""Effective wage rates, basic payroll snapshots and payment ledger."""

from alembic import op
import sqlalchemy as sa

revision = "0015"
down_revision = "0014"
branch_labels = None
depends_on = None


def scope():
    return [
        sa.Column("id", sa.String(36), primary_key=True),
        sa.Column(
            "branch_id", sa.String(36), sa.ForeignKey("branches.id"), nullable=False
        ),
        sa.Column(
            "employee_id", sa.String(36), sa.ForeignKey("employees.id"), nullable=False
        ),
    ]


def upgrade():
    from sqlalchemy.dialects.postgresql import JSONB

    op.create_table(
        "wage_rates",
        *scope(),
        sa.Column("effective_day", sa.String(10), nullable=False),
        sa.Column("hourly_vnd", sa.Integer, nullable=False),
        sa.Column(
            "created_by", sa.String(36), sa.ForeignKey("users.id"), nullable=False
        ),
        sa.Column("reason", sa.String(500), nullable=False),
        sa.Column("created_at", sa.DateTime(timezone=True), nullable=False),
        sa.UniqueConstraint("employee_id", "effective_day"),
        sa.CheckConstraint("hourly_vnd > 0 AND hourly_vnd <= 100000000"),
    )
    op.create_table(
        "payrolls",
        *scope(),
        sa.Column("month", sa.String(7), nullable=False),
        sa.Column("status", sa.String(20), nullable=False),
        sa.Column("version", sa.Integer, nullable=False),
        sa.Column("snapshot", JSONB, nullable=False),
        sa.Column("total_vnd", sa.BigInteger, nullable=False),
        sa.Column(
            "created_by", sa.String(36), sa.ForeignKey("users.id"), nullable=False
        ),
        sa.Column("approved_by", sa.String(36), sa.ForeignKey("users.id")),
        sa.Column("created_at", sa.DateTime(timezone=True), nullable=False),
        sa.Column("approved_at", sa.DateTime(timezone=True)),
        sa.UniqueConstraint("employee_id", "month"),
        sa.CheckConstraint("status in ('draft','approved')"),
        sa.CheckConstraint("total_vnd >= 0"),
    )
    op.create_table(
        "payroll_payments",
        sa.Column("id", sa.String(36), primary_key=True),
        sa.Column(
            "payroll_id", sa.String(36), sa.ForeignKey("payrolls.id"), nullable=False
        ),
        sa.Column("amount_vnd", sa.BigInteger, nullable=False),
        sa.Column("method", sa.String(20), nullable=False),
        sa.Column("reference", sa.String(120), nullable=False),
        sa.Column("reason", sa.String(500), nullable=False),
        sa.Column("idempotency_key", sa.String(80), nullable=False),
        sa.Column(
            "recorded_by", sa.String(36), sa.ForeignKey("users.id"), nullable=False
        ),
        sa.Column("paid_at", sa.DateTime(timezone=True), nullable=False),
        sa.Column("created_at", sa.DateTime(timezone=True), nullable=False),
        sa.UniqueConstraint("payroll_id", "idempotency_key"),
        sa.CheckConstraint("amount_vnd > 0"),
        sa.CheckConstraint("method in ('cash','bank_transfer')"),
    )
    for table in ("wage_rates", "payrolls"):
        for column in ("branch_id", "employee_id"):
            op.create_index(f"ix_{table}_{column}", table, [column])
    op.create_index(
        "ix_payroll_payments_payroll_id", "payroll_payments", ["payroll_id"]
    )
    for table in ("wage_rates", "payroll_payments"):
        op.execute(
            f"CREATE TRIGGER immutable_{table} BEFORE UPDATE OR DELETE ON {table} FOR EACH ROW EXECUTE FUNCTION preserve_work_evidence()"
        )
    op.execute("""CREATE FUNCTION preserve_closed_payroll() RETURNS trigger LANGUAGE plpgsql AS $$
        BEGIN IF OLD.status='approved' THEN RAISE EXCEPTION 'Closed payroll is immutable'; END IF;
        IF TG_OP='DELETE' THEN RETURN OLD; END IF; RETURN NEW; END $$""")
    op.execute(
        "CREATE TRIGGER immutable_closed_payroll BEFORE UPDATE OR DELETE ON payrolls FOR EACH ROW EXECUTE FUNCTION preserve_closed_payroll()"
    )
    op.execute("""CREATE FUNCTION guard_payroll_payment() RETURNS trigger LANGUAGE plpgsql AS $$
        DECLARE due bigint; state text; paid bigint;
        BEGIN
            SELECT total_vnd,status INTO due,state FROM payrolls WHERE id=NEW.payroll_id FOR UPDATE;
            SELECT coalesce(sum(amount_vnd),0) INTO paid FROM payroll_payments WHERE payroll_id=NEW.payroll_id;
            IF state IS DISTINCT FROM 'approved' OR NEW.amount_vnd+paid>due THEN
                RAISE EXCEPTION 'Payment requires approved payroll and cannot exceed outstanding amount' USING ERRCODE='23514';
            END IF;
            RETURN NEW;
        END $$""")
    op.execute(
        "CREATE TRIGGER guard_payroll_payment BEFORE INSERT ON payroll_payments FOR EACH ROW EXECUTE FUNCTION guard_payroll_payment()"
    )


def downgrade():
    for table in ("payroll_payments", "payrolls", "wage_rates"):
        op.drop_table(table)
    op.execute("DROP FUNCTION preserve_closed_payroll()")
    op.execute("DROP FUNCTION guard_payroll_payment()")
