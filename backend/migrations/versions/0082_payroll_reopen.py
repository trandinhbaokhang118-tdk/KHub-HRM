"""Retain every closed statement and protect replacement work evidence."""

from alembic import op

revision = "0082"
down_revision = "0081"
branch_labels = depends_on = None


def upgrade():
    op.execute("""CREATE TABLE payroll_revisions (
        id varchar(36) PRIMARY KEY,
        payroll_id varchar(36) NOT NULL REFERENCES payrolls(id),
        version integer NOT NULL, snapshot jsonb NOT NULL, total_vnd bigint NOT NULL,
        approved_by varchar(36) REFERENCES users(id), approved_at timestamptz,
        reopened_by varchar(36) NOT NULL REFERENCES users(id),
        reason varchar(500) NOT NULL CHECK (length(trim(reason))>=10),
        created_at timestamptz NOT NULL, UNIQUE(payroll_id,version))""")
    op.execute(
        "CREATE TRIGGER immutable_payroll_revision BEFORE UPDATE OR DELETE ON payroll_revisions FOR EACH ROW EXECUTE FUNCTION preserve_work_evidence()"
    )
    op.execute("""CREATE OR REPLACE FUNCTION preserve_closed_payroll() RETURNS trigger LANGUAGE plpgsql AS $$
    BEGIN
      IF OLD.status='approved' THEN
        IF TG_OP='DELETE' THEN RAISE EXCEPTION 'Closed payroll is immutable'; END IF;
        IF NEW.status != 'draft' OR NEW.version != OLD.version+1
          OR NEW.approved_at IS NOT NULL OR NEW.approved_by IS NOT NULL
          OR (to_jsonb(NEW)-ARRAY['status','version','approved_by','approved_at']) IS DISTINCT FROM
             (to_jsonb(OLD)-ARRAY['status','version','approved_by','approved_at'])
          OR NOT EXISTS (SELECT 1 FROM payroll_revisions r WHERE r.payroll_id=OLD.id
            AND r.version=OLD.version AND r.total_vnd=OLD.total_vnd AND r.snapshot=OLD.snapshot
            AND r.approved_at IS NOT DISTINCT FROM OLD.approved_at AND r.approved_by IS NOT DISTINCT FROM OLD.approved_by)
          OR EXISTS(SELECT FROM payroll_payments p WHERE p.payroll_id=OLD.id AND NOT EXISTS
             (SELECT FROM payroll_payment_reversals r WHERE r.payment_id=p.id))
          OR EXISTS(SELECT FROM payroll_deliveries d WHERE d.payroll_id=OLD.id AND d.status!='cancelled')
        THEN RAISE EXCEPTION 'Closed payroll is immutable'; END IF;
      END IF;
      IF TG_OP='DELETE' THEN RETURN OLD; END IF; RETURN NEW;
    END $$""")
    op.execute(
        "ALTER TABLE approved_work ADD COLUMN replaced_by varchar(36) UNIQUE REFERENCES work_corrections(id)"
    )
    op.execute("ALTER TABLE approved_work DROP CONSTRAINT no_approved_work_overlap")
    op.execute(
        "ALTER TABLE approved_work ADD CONSTRAINT no_approved_work_overlap EXCLUDE USING gist (employee_id WITH =, tstzrange(start_at,end_at,'[)') WITH &&) WHERE (replaced_by IS NULL)"
    )
    op.execute("""CREATE FUNCTION preserve_replaced_work() RETURNS trigger LANGUAGE plpgsql AS $$
    BEGIN
      IF TG_OP='DELETE' THEN RAISE EXCEPTION 'Approved work is immutable'; END IF;
      IF OLD.replaced_by IS NOT NULL OR NEW.replaced_by IS NULL
        OR (to_jsonb(NEW)-'replaced_by') IS DISTINCT FROM (to_jsonb(OLD)-'replaced_by')
        OR NOT EXISTS(SELECT FROM work_corrections c WHERE c.id=NEW.replaced_by
           AND c.branch_id=OLD.branch_id AND c.employee_id=OLD.employee_id
           AND c.details->>'replaces_work'=OLD.id AND c.status='pending')
      THEN RAISE EXCEPTION 'Approved work is immutable'; END IF;
      RETURN NEW;
    END $$""")
    op.execute("DROP TRIGGER immutable_approved_work ON approved_work")
    op.execute(
        "CREATE TRIGGER immutable_approved_work BEFORE UPDATE OR DELETE ON approved_work FOR EACH ROW EXECUTE FUNCTION preserve_replaced_work()"
    )


def downgrade():
    op.execute("""DO $$ BEGIN IF EXISTS(SELECT FROM payroll_revisions) OR EXISTS(SELECT FROM approved_work WHERE replaced_by IS NOT NULL)
        THEN RAISE EXCEPTION 'Cannot discard payroll revisions'; END IF; END $$""")
    op.execute("DROP TRIGGER immutable_approved_work ON approved_work")
    op.execute("DROP FUNCTION preserve_replaced_work()")
    op.execute(
        "CREATE TRIGGER immutable_approved_work BEFORE UPDATE OR DELETE ON approved_work FOR EACH ROW EXECUTE FUNCTION preserve_work_evidence()"
    )
    op.execute("ALTER TABLE approved_work DROP CONSTRAINT no_approved_work_overlap")
    op.execute("ALTER TABLE approved_work DROP COLUMN replaced_by")
    op.execute(
        "ALTER TABLE approved_work ADD CONSTRAINT no_approved_work_overlap EXCLUDE USING gist (employee_id WITH =, tstzrange(start_at,end_at,'[)') WITH &&)"
    )
    op.execute("""CREATE OR REPLACE FUNCTION preserve_closed_payroll() RETURNS trigger LANGUAGE plpgsql AS $$
        BEGIN IF OLD.status='approved' THEN RAISE EXCEPTION 'Closed payroll is immutable'; END IF;
        IF TG_OP='DELETE' THEN RETURN OLD; END IF; RETURN NEW; END $$""")
    op.execute("DROP TABLE payroll_revisions")
