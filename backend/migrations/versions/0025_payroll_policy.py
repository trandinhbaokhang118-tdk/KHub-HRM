"""Versioned explicit payroll configuration and owner-confirmed executions."""

from alembic import op
import sqlalchemy as sa
from sqlalchemy.dialects.postgresql import JSONB

revision = "0025"
down_revision = "0024"
branch_labels = None
depends_on = None


def upgrade():
    op.create_table(
        "payroll_policies",
        sa.Column("id", sa.String(36), primary_key=True),
        sa.Column(
            "branch_id", sa.String(36), sa.ForeignKey("branches.id"), nullable=False
        ),
        sa.Column("kind", sa.String(24), nullable=False),
        sa.Column("version", sa.Integer(), nullable=False),
        sa.Column("effective_day", sa.String(10), nullable=False),
        sa.Column("active", sa.Boolean(), nullable=False),
        sa.Column("config", JSONB(), nullable=False),
        sa.Column("reference", sa.String(120), nullable=False),
        sa.Column("reason", sa.String(1000), nullable=False),
        sa.Column(
            "created_by", sa.String(36), sa.ForeignKey("users.id"), nullable=False
        ),
        sa.Column("idempotency_key", sa.String(80), nullable=False),
        sa.Column("created_at", sa.DateTime(timezone=True), nullable=False),
        sa.UniqueConstraint("branch_id", "kind", "version"),
        sa.UniqueConstraint("branch_id", "idempotency_key"),
        sa.CheckConstraint("version > 0"),
    )
    op.create_index("ix_payroll_policies_branch_id", "payroll_policies", ["branch_id"])
    op.create_table(
        "payroll_policy_executions",
        sa.Column("id", sa.String(36), primary_key=True),
        sa.Column(
            "policy_id",
            sa.String(36),
            sa.ForeignKey("payroll_policies.id"),
            nullable=False,
        ),
        sa.Column("month", sa.String(7), nullable=False),
        sa.Column("fingerprint", sa.String(64), nullable=False),
        sa.Column("results", JSONB(), nullable=False),
        sa.Column(
            "created_by", sa.String(36), sa.ForeignKey("users.id"), nullable=False
        ),
        sa.Column("created_at", sa.DateTime(timezone=True), nullable=False),
        sa.UniqueConstraint("policy_id", "month"),
    )
    op.create_index(
        "ix_payroll_policy_executions_policy_id",
        "payroll_policy_executions",
        ["policy_id"],
    )
    op.execute(
        """CREATE FUNCTION reject_payroll_policy_change() RETURNS trigger LANGUAGE plpgsql AS $$ BEGIN RAISE EXCEPTION 'Payroll policy versions and executions are immutable' USING ERRCODE = '23514'; END $$"""
    )
    for table in ("payroll_policies", "payroll_policy_executions"):
        op.execute(
            f"CREATE TRIGGER immutable_{table} BEFORE UPDATE OR DELETE ON {table} FOR EACH ROW EXECUTE FUNCTION reject_payroll_policy_change()"
        )


def downgrade():
    op.drop_table("payroll_policy_executions")
    op.drop_table("payroll_policies")
    op.execute("DROP FUNCTION reject_payroll_policy_change()")
