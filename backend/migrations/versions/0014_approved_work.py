"""Manual work exceptions and immutable independently approved work."""

from alembic import op
import sqlalchemy as sa

revision = "0014"
down_revision = "0013"
branch_labels = None
depends_on = None


def intervals():
    return [
        sa.Column("start_at", sa.DateTime(timezone=True), nullable=False),
        sa.Column("end_at", sa.DateTime(timezone=True), nullable=False),
        sa.Column("break_start", sa.DateTime(timezone=True)),
        sa.Column("break_end", sa.DateTime(timezone=True)),
    ]


def identity_scope():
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
    op.create_table(
        "work_corrections",
        *identity_scope(),
        *intervals(),
        sa.Column("reason", sa.String(1000), nullable=False),
        sa.Column("status", sa.String(20), nullable=False),
        sa.Column("version", sa.Integer, nullable=False),
        sa.Column("created_at", sa.DateTime(timezone=True), nullable=False),
        sa.CheckConstraint("status in ('pending','approved','rejected','cancelled')"),
        sa.CheckConstraint(
            "end_at > start_at AND end_at <= start_at + interval '24 hours'"
        ),
        sa.CheckConstraint(
            "(break_start IS NULL AND break_end IS NULL) OR (break_start IS NOT NULL AND break_end IS NOT NULL AND break_start >= start_at AND break_end <= end_at AND break_end > break_start AND break_end - break_start < end_at - start_at)"
        ),
    )
    op.create_table(
        "work_decisions",
        sa.Column("id", sa.String(36), primary_key=True),
        sa.Column(
            "correction_id",
            sa.String(36),
            sa.ForeignKey("work_corrections.id"),
            nullable=False,
        ),
        sa.Column("actor_id", sa.String(36), sa.ForeignKey("users.id"), nullable=False),
        sa.Column("action", sa.String(20), nullable=False),
        sa.Column("reason", sa.String(1000), nullable=False),
        sa.Column("version", sa.Integer, nullable=False),
        sa.Column("created_at", sa.DateTime(timezone=True), nullable=False),
        sa.UniqueConstraint("correction_id", "version"),
    )
    op.create_table(
        "approved_work",
        *identity_scope(),
        *intervals(),
        sa.Column(
            "correction_id",
            sa.String(36),
            sa.ForeignKey("work_corrections.id"),
            nullable=False,
            unique=True,
        ),
        sa.Column(
            "approved_by", sa.String(36), sa.ForeignKey("users.id"), nullable=False
        ),
        sa.Column("created_at", sa.DateTime(timezone=True), nullable=False),
        sa.CheckConstraint("end_at > start_at"),
        sa.CheckConstraint(
            "(break_start IS NULL AND break_end IS NULL) OR (break_start IS NOT NULL AND break_end IS NOT NULL AND break_start >= start_at AND break_end <= end_at AND break_end > break_start AND break_end - break_start < end_at - start_at)"
        ),
    )
    for table in ("work_corrections", "approved_work"):
        for field in ("branch_id", "employee_id"):
            op.create_index(f"ix_{table}_{field}", table, [field])
    op.create_index(
        "ix_work_decisions_correction_id", "work_decisions", ["correction_id"]
    )
    op.execute(
        "ALTER TABLE approved_work ADD CONSTRAINT no_approved_work_overlap EXCLUDE USING gist (employee_id WITH =, tstzrange(start_at,end_at,'[)') WITH &&)"
    )
    op.execute("""CREATE FUNCTION preserve_work_evidence() RETURNS trigger LANGUAGE plpgsql AS $$
        BEGIN RAISE EXCEPTION 'Approved work and decisions are immutable'; END $$""")
    for table in ("approved_work", "work_decisions"):
        op.execute(
            f"CREATE TRIGGER immutable_{table} BEFORE UPDATE OR DELETE ON {table} FOR EACH ROW EXECUTE FUNCTION preserve_work_evidence()"
        )


def downgrade():
    for table in ("approved_work", "work_decisions", "work_corrections"):
        op.drop_table(table)
    op.execute("DROP FUNCTION preserve_work_evidence()")
