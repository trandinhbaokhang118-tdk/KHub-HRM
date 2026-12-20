"""Enforce the effective outstanding amount after a partial payment."""

from alembic import op

revision = "0084"
down_revision = "0083"
branch_labels = None
depends_on = None


def upgrade():
    op.execute("""CREATE OR REPLACE FUNCTION guard_payroll_payment() RETURNS trigger LANGUAGE plpgsql AS $$
    DECLARE due bigint; state text; paid bigint;
    BEGIN
      SELECT total_vnd,status INTO due,state FROM payrolls WHERE id=NEW.payroll_id FOR UPDATE;
      SELECT coalesce((SELECT (details->>'payable_vnd')::bigint FROM paid_adjustments
        WHERE payroll_id=NEW.payroll_id ORDER BY sequence DESC LIMIT 1), due) INTO due;
      SELECT coalesce(sum(p.amount_vnd),0) INTO paid FROM payroll_payments p
      WHERE p.payroll_id=NEW.payroll_id AND NOT EXISTS(SELECT 1 FROM payroll_payment_reversals r WHERE r.payment_id=p.id);
      IF state IS DISTINCT FROM 'approved' OR NEW.amount_vnd+paid>due THEN
        RAISE EXCEPTION 'Payment requires approved payroll and cannot exceed outstanding amount' USING ERRCODE='23514';
      END IF;
      RETURN NEW;
    END $$""")


def downgrade():
    op.execute("""DO $$ BEGIN IF EXISTS(SELECT FROM paid_adjustments WHERE details ? 'payable_vnd')
        THEN RAISE EXCEPTION 'Cannot discard adjusted payment limits'; END IF; END $$""")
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
