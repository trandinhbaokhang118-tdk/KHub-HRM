"""Keep paid wage corrections separate from the original payment."""

from alembic import op

revision = "0083"
down_revision = "0082"
branch_labels = None
depends_on = None


def upgrade():
    op.execute("""CREATE TABLE paid_adjustments (
        id varchar(36) PRIMARY KEY,
        payroll_id varchar(36) NOT NULL REFERENCES payrolls(id),
        sequence integer NOT NULL CHECK(sequence>0),
        target_month varchar(7) NOT NULL,
        details jsonb NOT NULL,
        approved_by varchar(36) NOT NULL REFERENCES users(id),
        created_at timestamptz NOT NULL, UNIQUE(payroll_id,sequence))""")
    op.execute(
        "CREATE TRIGGER immutable_paid_adjustment BEFORE UPDATE OR DELETE ON paid_adjustments FOR EACH ROW EXECUTE FUNCTION preserve_work_evidence()"
    )


def downgrade():
    op.execute("""DO $$ BEGIN IF EXISTS(SELECT FROM paid_adjustments)
        THEN RAISE EXCEPTION 'Cannot discard wage corrections'; END IF; END $$""")
    op.drop_table("paid_adjustments")
