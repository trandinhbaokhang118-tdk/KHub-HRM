"""Versioned approval definitions and object-scoped, audited step execution."""

from alembic import op
import sqlalchemy as sa
from sqlalchemy.dialects.postgresql import JSONB

revision = "0031"
down_revision = "0030"
branch_labels = depends_on = None


def upgrade():
    op.create_table(
        "approval_definitions",
        sa.Column("id", sa.String(36), primary_key=True),
        sa.Column(
            "branch_id", sa.String(36), sa.ForeignKey("branches.id"), nullable=False
        ),
        sa.Column("kind", sa.String(20), nullable=False),
        sa.Column("version", sa.Integer(), nullable=False),
        sa.Column("active", sa.Boolean(), nullable=False),
        sa.Column("steps", JSONB(), nullable=False),
        sa.Column("actor_id", sa.String(36), sa.ForeignKey("users.id"), nullable=False),
        sa.Column("reason", sa.String(500), nullable=False),
        sa.Column("created_at", sa.DateTime(timezone=True), nullable=False),
        sa.UniqueConstraint("branch_id", "kind", "version"),
        sa.CheckConstraint(
            "version>=1 AND kind in ('leave','attendance','profile','task','swap') AND jsonb_typeof(steps)='array' AND jsonb_array_length(steps)<=5 AND (NOT active OR jsonb_array_length(steps)>=1)"
        ),
    )
    op.create_index(
        "ix_approval_definitions_branch_id", "approval_definitions", ["branch_id"]
    )
    op.create_table(
        "approval_cases",
        sa.Column("id", sa.String(36), primary_key=True),
        sa.Column(
            "branch_id", sa.String(36), sa.ForeignKey("branches.id"), nullable=False
        ),
        sa.Column(
            "definition_id",
            sa.String(36),
            sa.ForeignKey("approval_definitions.id"),
            nullable=False,
        ),
        sa.Column("kind", sa.String(20), nullable=False),
        sa.Column("object_id", sa.String(36), nullable=False),
        sa.Column(
            "employee_id", sa.String(36), sa.ForeignKey("employees.id"), nullable=False
        ),
        sa.Column("cycle", sa.Integer(), nullable=False),
        sa.Column("object_version", sa.Integer(), nullable=False),
        sa.Column("version", sa.Integer(), nullable=False),
        sa.Column("steps", JSONB(), nullable=False),
        sa.Column("blocked_users", JSONB(), nullable=False),
        sa.Column("current_step", sa.Integer(), nullable=False),
        sa.Column("current_reviewers", JSONB(), nullable=False),
        sa.Column("status", sa.String(20), nullable=False),
        sa.Column("created_at", sa.DateTime(timezone=True), nullable=False),
        sa.UniqueConstraint("kind", "object_id", "cycle"),
        sa.CheckConstraint(
            "version>=1 AND cycle>=1 AND object_version>=1 AND current_step>=0 AND current_step<=jsonb_array_length(steps) AND jsonb_typeof(steps)='array' AND jsonb_array_length(steps) BETWEEN 1 AND 5 AND status in ('pending','approved','rejected','cancelled','returned')"
        ),
        sa.CheckConstraint(
            "(status='pending' AND current_reviewers=steps->current_step->'reviewers') OR (status<>'pending' AND current_reviewers='[]'::jsonb)"
        ),
    )
    for column in ("branch_id", "object_id"):
        op.create_index("ix_approval_cases_" + column, "approval_cases", [column])
    op.execute(
        "CREATE UNIQUE INDEX approval_case_pending ON approval_cases(kind,object_id) WHERE status='pending'"
    )
    op.create_table(
        "approval_case_events",
        sa.Column("id", sa.String(36), primary_key=True),
        sa.Column(
            "case_id", sa.String(36), sa.ForeignKey("approval_cases.id"), nullable=False
        ),
        sa.Column("version", sa.Integer(), nullable=False),
        sa.Column("actor_id", sa.String(36), sa.ForeignKey("users.id"), nullable=False),
        sa.Column("action", sa.String(24), nullable=False),
        sa.Column("reason", sa.String(500), nullable=False),
        sa.Column("snapshot", JSONB(), nullable=False),
        sa.Column("created_at", sa.DateTime(timezone=True), nullable=False),
        sa.UniqueConstraint("case_id", "version"),
    )
    op.create_index(
        "ix_approval_case_events_case_id", "approval_case_events", ["case_id"]
    )
    op.execute(
        """CREATE FUNCTION immutable_approval_record() RETURNS trigger LANGUAGE plpgsql AS $$ BEGIN RAISE EXCEPTION 'Approval definition/event append only' USING ERRCODE='23514'; END $$"""
    )
    for table in ("approval_definitions", "approval_case_events"):
        op.execute(
            f"CREATE TRIGGER immutable_approval_record BEFORE UPDATE OR DELETE ON {table} FOR EACH ROW EXECUTE FUNCTION immutable_approval_record()"
        )
    op.execute("""CREATE FUNCTION guard_approval_case() RETURNS trigger LANGUAGE plpgsql AS $$ BEGIN
      IF TG_OP='DELETE' THEN RAISE EXCEPTION 'Approval case must retain history' USING ERRCODE='23514'; END IF;
      IF TG_OP='UPDATE' AND (NEW.id<>OLD.id OR NEW.branch_id<>OLD.branch_id OR NEW.definition_id<>OLD.definition_id OR NEW.kind<>OLD.kind OR NEW.object_id<>OLD.object_id OR NEW.employee_id<>OLD.employee_id OR NEW.cycle<>OLD.cycle OR NEW.blocked_users<>OLD.blocked_users OR NEW.version<>OLD.version+1 OR NEW.current_step<OLD.current_step OR OLD.status<>'pending') THEN RAISE EXCEPTION 'Approval identity/version/progress immutable' USING ERRCODE='23514'; END IF;
      IF NOT EXISTS(SELECT 1 FROM approval_definitions WHERE id=NEW.definition_id AND branch_id=NEW.branch_id AND kind=NEW.kind) OR NOT EXISTS(SELECT 1 FROM employees WHERE id=NEW.employee_id AND branch_id=NEW.branch_id) THEN RAISE EXCEPTION 'Approval case branch scope invalid' USING ERRCODE='23514'; END IF;
      IF NOT ((NEW.kind='leave' AND EXISTS(SELECT 1 FROM leave_requests WHERE id=NEW.object_id AND branch_id=NEW.branch_id AND employee_id=NEW.employee_id)) OR (NEW.kind='attendance' AND EXISTS(SELECT 1 FROM work_corrections WHERE id=NEW.object_id AND branch_id=NEW.branch_id AND employee_id=NEW.employee_id)) OR (NEW.kind='profile' AND EXISTS(SELECT 1 FROM profile_requests WHERE id=NEW.object_id AND branch_id=NEW.branch_id AND employee_id=NEW.employee_id)) OR (NEW.kind='task' AND EXISTS(SELECT 1 FROM staff_tasks WHERE id=NEW.object_id AND branch_id=NEW.branch_id AND employee_id=NEW.employee_id)) OR (NEW.kind='swap' AND EXISTS(SELECT 1 FROM swaps WHERE id=NEW.object_id AND branch_id=NEW.branch_id AND requester_id=NEW.employee_id))) THEN RAISE EXCEPTION 'Approval case object scope invalid' USING ERRCODE='23514'; END IF;
      RETURN NEW; END $$""")
    op.execute(
        "CREATE TRIGGER approval_case_guard BEFORE INSERT OR UPDATE OR DELETE ON approval_cases FOR EACH ROW EXECUTE FUNCTION guard_approval_case()"
    )


def downgrade():
    op.drop_table("approval_case_events")
    op.drop_table("approval_cases")
    op.drop_table("approval_definitions")
    op.execute("DROP FUNCTION guard_approval_case()")
    op.execute("DROP FUNCTION immutable_approval_record()")
