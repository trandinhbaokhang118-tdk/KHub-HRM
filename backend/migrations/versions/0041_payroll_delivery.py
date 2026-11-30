"""Payroll feature access, delivery acknowledgments and payment reversals."""
from alembic import op
import sqlalchemy as sa

revision = "0041"
down_revision = "0040"
branch_labels = depends_on = None


def upgrade():
    op.create_table("payroll_access",
        sa.Column("branch_id", sa.String(36), sa.ForeignKey("branches.id"), primary_key=True),
        sa.Column("plan_name", sa.String(80), nullable=False),
        sa.Column("expires_at", sa.DateTime(timezone=True), nullable=False))
    op.create_table("payroll_deliveries",
        sa.Column("id", sa.String(36), primary_key=True),
        sa.Column("payroll_id", sa.String(36), sa.ForeignKey("payrolls.id"), nullable=False),
        sa.Column("notification_id", sa.String(36), sa.ForeignKey("notifications.id"), nullable=False, unique=True),
        sa.Column("deadline", sa.DateTime(timezone=True), nullable=False),
        sa.Column("reminder_minutes", sa.Integer, nullable=False),
        sa.Column("note", sa.String(500), nullable=False),
        sa.Column("status", sa.String(20), nullable=False),
        sa.Column("created_at", sa.DateTime(timezone=True), nullable=False),
        sa.Column("confirmed_at", sa.DateTime(timezone=True)),
        sa.Column("reminded_at", sa.DateTime(timezone=True)),
        sa.CheckConstraint("status in ('sent','confirmed','cancelled')"),
        sa.CheckConstraint("reminder_minutes >= 0 AND reminder_minutes <= 10080"))
    op.create_index("ix_payroll_deliveries_payroll_id", "payroll_deliveries", ["payroll_id"])
    op.create_index("uq_payroll_delivery_active", "payroll_deliveries", ["payroll_id"], unique=True, postgresql_where=sa.text("status <> 'cancelled'"))
    op.create_table("payroll_payment_reversals",
        sa.Column("id", sa.String(36), primary_key=True),
        sa.Column("payment_id", sa.String(36), sa.ForeignKey("payroll_payments.id"), nullable=False, unique=True),
        sa.Column("reason", sa.String(500), nullable=False),
        sa.Column("recorded_by", sa.String(36), sa.ForeignKey("users.id"), nullable=False),
        sa.Column("created_at", sa.DateTime(timezone=True), nullable=False))
    op.execute("CREATE TRIGGER immutable_payroll_payment_reversals BEFORE UPDATE OR DELETE ON payroll_payment_reversals FOR EACH ROW EXECUTE FUNCTION preserve_work_evidence()")
    op.execute("""CREATE FUNCTION guard_payroll_reversal() RETURNS trigger LANGUAGE plpgsql AS $$
    DECLARE pid text;
    BEGIN
      SELECT payroll_id INTO pid FROM payroll_payments WHERE id=NEW.payment_id;
      PERFORM 1 FROM payrolls WHERE id=pid FOR UPDATE;
      RETURN NEW;
    END $$""")
    op.execute("CREATE TRIGGER guard_payroll_reversal BEFORE INSERT ON payroll_payment_reversals FOR EACH ROW EXECUTE FUNCTION guard_payroll_reversal()")
    op.execute("""CREATE OR REPLACE FUNCTION guard_payroll_payment() RETURNS trigger LANGUAGE plpgsql AS $$
    DECLARE due bigint; state text; paid bigint;
    BEGIN
      SELECT total_vnd,status INTO due,state FROM payrolls WHERE id=NEW.payroll_id FOR UPDATE;
      SELECT coalesce(sum(p.amount_vnd),0) INTO paid FROM payroll_payments p
      WHERE p.payroll_id=NEW.payroll_id AND NOT EXISTS(SELECT 1 FROM payroll_payment_reversals r WHERE r.payment_id=p.id);
      IF state IS DISTINCT FROM 'approved' OR NEW.amount_vnd+paid>due THEN
        RAISE EXCEPTION 'Payment requires approved payroll and cannot exceed outstanding amount' USING ERRCODE='23514';
      END IF;
      RETURN NEW;
    END $$""")


def downgrade():
    raise RuntimeError("Financial evidence must be retained; use a forward migration.")
