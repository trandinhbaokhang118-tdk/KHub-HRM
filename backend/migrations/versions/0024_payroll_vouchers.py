"""Audited payroll sources, KPI and guarded material-damage recovery."""

from alembic import op
import sqlalchemy as sa
from sqlalchemy.dialects.postgresql import JSONB

revision = "0024"
down_revision = "0023"
branch_labels = None
depends_on = None


def ident():
    return sa.Column("id", sa.String(36), primary_key=True)


def ref(name, table, nullable=False):
    return sa.Column(
        name, sa.String(36), sa.ForeignKey(table + ".id"), nullable=nullable
    )


def upgrade():
    op.create_table(
        "kpi_assessments",
        ident(),
        ref("branch_id", "branches"),
        ref("employee_id", "employees"),
        sa.Column("month", sa.String(7), nullable=False),
        sa.Column("reference", sa.String(120), nullable=False),
        sa.Column("criteria", JSONB(), nullable=False),
        sa.Column("score_bps", sa.Integer(), nullable=False),
        sa.Column("note", sa.String(3000), nullable=False),
        sa.Column("status", sa.String(20), nullable=False),
        sa.Column("version", sa.Integer(), nullable=False),
        sa.Column("idempotency_key", sa.String(80), nullable=False),
        ref("created_by", "users"),
        sa.Column("created_at", sa.DateTime(timezone=True), nullable=False),
        sa.UniqueConstraint("branch_id", "reference"),
        sa.UniqueConstraint("branch_id", "idempotency_key"),
        sa.CheckConstraint("status in ('draft','approved','void')"),
        sa.CheckConstraint("score_bps >= 0 AND score_bps <= 10000"),
    )
    for column in ("branch_id", "employee_id"):
        op.create_index("ix_kpi_assessments_" + column, "kpi_assessments", [column])
    op.create_index(
        "uq_kpi_current_month",
        "kpi_assessments",
        ["employee_id", "month"],
        unique=True,
        postgresql_where=sa.text("status <> 'void'"),
    )
    op.create_table(
        "kpi_events",
        ident(),
        ref("assessment_id", "kpi_assessments"),
        ref("actor_id", "users"),
        sa.Column("action", sa.String(20), nullable=False),
        sa.Column("reason", sa.String(500), nullable=False),
        sa.Column("version", sa.Integer(), nullable=False),
        sa.Column("created_at", sa.DateTime(timezone=True), nullable=False),
        sa.UniqueConstraint("assessment_id", "version"),
    )
    op.create_index("ix_kpi_events_assessment_id", "kpi_events", ["assessment_id"])
    op.create_table(
        "payroll_vouchers",
        ident(),
        ref("branch_id", "branches"),
        ref("employee_id", "employees"),
        sa.Column("month", sa.String(7), nullable=False),
        sa.Column("kind", sa.String(20), nullable=False),
        sa.Column("amount_vnd", sa.BigInteger(), nullable=False),
        sa.Column("employer_vnd", sa.BigInteger(), nullable=False),
        sa.Column("reference", sa.String(120), nullable=False),
        sa.Column("reason", sa.String(1000), nullable=False),
        sa.Column("details", JSONB(), nullable=False),
        ref("incident_id", "incidents", True),
        ref("assessment_id", "kpi_assessments", True),
        sa.Column("status", sa.String(24), nullable=False),
        sa.Column("version", sa.Integer(), nullable=False),
        sa.Column("idempotency_key", sa.String(80), nullable=False),
        ref("created_by", "users"),
        sa.Column("created_at", sa.DateTime(timezone=True), nullable=False),
        sa.UniqueConstraint("branch_id", "reference"),
        sa.UniqueConstraint("branch_id", "idempotency_key"),
        sa.CheckConstraint("kind in ('credit','performance','debit','insurance')"),
        sa.CheckConstraint(
            "status in ('draft','pending_employee','acknowledged','approved','rejected','void')"
        ),
        sa.CheckConstraint(
            "amount_vnd >= 0 AND amount_vnd <= 1000000000000 AND employer_vnd >= 0 AND employer_vnd <= 1000000000000"
        ),
        sa.CheckConstraint("kind = 'insurance' OR amount_vnd > 0"),
        sa.CheckConstraint("(kind = 'debit') = (incident_id IS NOT NULL)"),
        sa.CheckConstraint("(kind = 'performance') = (assessment_id IS NOT NULL)"),
    )
    for column in ("branch_id", "employee_id", "incident_id"):
        op.create_index("ix_payroll_vouchers_" + column, "payroll_vouchers", [column])
    op.create_index(
        "uq_insurance_approved_month",
        "payroll_vouchers",
        ["employee_id", "month"],
        unique=True,
        postgresql_where=sa.text("kind = 'insurance' AND status = 'approved'"),
    )
    op.create_index(
        "uq_performance_assessment",
        "payroll_vouchers",
        ["assessment_id"],
        unique=True,
        postgresql_where=sa.text(
            "kind = 'performance' AND status NOT IN ('void','rejected')"
        ),
    )
    op.create_table(
        "payroll_voucher_events",
        ident(),
        ref("voucher_id", "payroll_vouchers"),
        ref("actor_id", "users"),
        sa.Column("action", sa.String(20), nullable=False),
        sa.Column("reason", sa.String(500), nullable=False),
        sa.Column("checks", JSONB(), nullable=False),
        sa.Column("version", sa.Integer(), nullable=False),
        sa.Column("created_at", sa.DateTime(timezone=True), nullable=False),
        sa.UniqueConstraint("voucher_id", "version"),
    )
    op.create_index(
        "ix_payroll_voucher_events_voucher_id", "payroll_voucher_events", ["voucher_id"]
    )
    op.execute(
        """CREATE FUNCTION preserve_payroll_source_event() RETURNS trigger LANGUAGE plpgsql AS $$ BEGIN RAISE EXCEPTION 'Payroll source events are immutable' USING ERRCODE='23514'; END $$"""
    )
    for table in ("kpi_events", "payroll_voucher_events"):
        op.execute(
            f"CREATE TRIGGER immutable_{table} BEFORE UPDATE OR DELETE ON {table} FOR EACH ROW EXECUTE FUNCTION preserve_payroll_source_event()"
        )
    op.execute("""CREATE FUNCTION guard_kpi_source() RETURNS trigger LANGUAGE plpgsql AS $$ BEGIN
      IF TG_OP='DELETE' THEN RAISE EXCEPTION 'KPI source cannot be deleted' USING ERRCODE='23514'; END IF;
      IF to_jsonb(NEW)-ARRAY['status','version'] IS DISTINCT FROM to_jsonb(OLD)-ARRAY['status','version'] OR NEW.version <> OLD.version+1 OR OLD.status='void' OR NOT (NEW.status='void' OR (OLD.status='draft' AND NEW.status='approved')) THEN RAISE EXCEPTION 'Invalid KPI source mutation' USING ERRCODE='23514'; END IF;
      IF NEW.status='void' AND EXISTS(SELECT 1 FROM payroll_vouchers WHERE assessment_id=OLD.id AND status NOT IN ('void','rejected')) THEN RAISE EXCEPTION 'KPI has an active bonus source' USING ERRCODE='23514'; END IF;
      RETURN NEW; END $$""")
    op.execute(
        "CREATE TRIGGER guard_kpi_source BEFORE UPDATE OR DELETE ON kpi_assessments FOR EACH ROW EXECUTE FUNCTION guard_kpi_source()"
    )
    op.execute("""CREATE FUNCTION guard_payroll_voucher() RETURNS trigger LANGUAGE plpgsql AS $$
      DECLARE ceiling bigint; incident_employee text; incident_branch text; incident_state text; collected bigint; reserved bigint;
      BEGIN
      IF TG_OP='DELETE' THEN RAISE EXCEPTION 'Payroll sources cannot be deleted' USING ERRCODE='23514'; END IF;
      IF EXISTS(SELECT 1 FROM payrolls WHERE employee_id=NEW.employee_id AND month=NEW.month AND status='approved') THEN RAISE EXCEPTION 'Payroll month is closed' USING ERRCODE='23514'; END IF;
      IF TG_OP='INSERT' THEN
        IF NEW.status <> (CASE WHEN NEW.kind='debit' THEN 'pending_employee' ELSE 'draft' END) OR NEW.version<>1 THEN RAISE EXCEPTION 'Payroll source must start pending' USING ERRCODE='23514'; END IF;
        RETURN NEW;
      END IF;
      IF to_jsonb(NEW)-ARRAY['status','version'] IS DISTINCT FROM to_jsonb(OLD)-ARRAY['status','version'] OR NEW.version<>OLD.version+1 OR OLD.status IN ('void','rejected') THEN RAISE EXCEPTION 'Invalid source mutation' USING ERRCODE='23514'; END IF;
      IF NOT (NEW.status='void' OR (NEW.kind='debit' AND OLD.status='pending_employee' AND NEW.status IN ('acknowledged','rejected')) OR (NEW.kind='debit' AND OLD.status='acknowledged' AND NEW.status='approved') OR (NEW.kind<>'debit' AND OLD.status='draft' AND NEW.status='approved')) THEN RAISE EXCEPTION 'Invalid source state' USING ERRCODE='23514'; END IF;
      IF NEW.kind='debit' AND NEW.status='approved' THEN
        SELECT agreed_vnd,employee_id,branch_id,status INTO ceiling,incident_employee,incident_branch,incident_state FROM incidents WHERE id=NEW.incident_id FOR UPDATE;
        SELECT coalesce(sum(amount_vnd),0) INTO collected FROM incident_collections WHERE incident_id=NEW.incident_id;
        SELECT coalesce(sum(amount_vnd),0) INTO reserved FROM payroll_vouchers WHERE incident_id=NEW.incident_id AND status='approved' AND id<>NEW.id;
        IF incident_state IS DISTINCT FROM 'resolved' OR incident_employee<>NEW.employee_id OR incident_branch<>NEW.branch_id OR collected+reserved+NEW.amount_vnd>ceiling THEN RAISE EXCEPTION 'Material recovery exceeds acknowledged obligation' USING ERRCODE='23514'; END IF;
      END IF;
      RETURN NEW; END $$""")
    op.execute(
        "CREATE TRIGGER guard_payroll_voucher BEFORE INSERT OR UPDATE OR DELETE ON payroll_vouchers FOR EACH ROW EXECUTE FUNCTION guard_payroll_voucher()"
    )
    op.execute("""CREATE OR REPLACE FUNCTION check_incident_collection() RETURNS trigger LANGUAGE plpgsql AS $$
      DECLARE ceiling bigint; current_status text; already bigint; reserved bigint;
      BEGIN
      SELECT agreed_vnd,status INTO ceiling,current_status FROM incidents WHERE id=NEW.incident_id FOR UPDATE;
      IF current_status <> 'resolved' THEN RAISE EXCEPTION 'incident not acknowledged'; END IF;
      SELECT coalesce(sum(amount_vnd),0) INTO already FROM incident_collections WHERE incident_id=NEW.incident_id;
      SELECT coalesce(sum(amount_vnd),0) INTO reserved FROM payroll_vouchers WHERE incident_id=NEW.incident_id AND status='approved';
      IF already+reserved+NEW.amount_vnd>ceiling THEN RAISE EXCEPTION 'incident collection exceeds unallocated balance' USING ERRCODE='23514'; END IF;
      RETURN NEW; END $$""")
    op.execute("""CREATE FUNCTION guard_pending_payroll_sources() RETURNS trigger LANGUAGE plpgsql AS $$ BEGIN
      IF NEW.status='approved' AND OLD.status<>'approved' AND EXISTS(SELECT 1 FROM payroll_vouchers WHERE employee_id=NEW.employee_id AND month=NEW.month AND status IN ('draft','pending_employee','acknowledged')) THEN RAISE EXCEPTION 'Payroll has unresolved source vouchers' USING ERRCODE='23514'; END IF;
      RETURN NEW; END $$""")
    op.execute(
        "CREATE TRIGGER guard_pending_payroll_sources BEFORE UPDATE ON payrolls FOR EACH ROW EXECUTE FUNCTION guard_pending_payroll_sources()"
    )


def downgrade():
    op.execute("DROP TRIGGER guard_pending_payroll_sources ON payrolls")
    op.execute("DROP FUNCTION guard_pending_payroll_sources()")
    op.execute(
        """CREATE OR REPLACE FUNCTION check_incident_collection() RETURNS trigger LANGUAGE plpgsql AS $$ DECLARE ceiling bigint; current_status text; already bigint; BEGIN SELECT agreed_vnd,status INTO ceiling,current_status FROM incidents WHERE id=NEW.incident_id FOR UPDATE; IF current_status<>'resolved' THEN RAISE EXCEPTION 'incident not acknowledged'; END IF; SELECT coalesce(sum(amount_vnd),0) INTO already FROM incident_collections WHERE incident_id=NEW.incident_id; IF already+NEW.amount_vnd>ceiling THEN RAISE EXCEPTION 'incident collection exceeds balance'; END IF; RETURN NEW; END $$"""
    )
    for table in (
        "payroll_voucher_events",
        "payroll_vouchers",
        "kpi_events",
        "kpi_assessments",
    ):
        op.drop_table(table)
    op.execute("DROP FUNCTION guard_payroll_voucher()")
    op.execute("DROP FUNCTION guard_kpi_source()")
    op.execute("DROP FUNCTION preserve_payroll_source_event()")
