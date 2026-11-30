"""Leave requests, configurable quotas and immutable decision audit."""

from alembic import op
import sqlalchemy as sa

revision = "0007"
down_revision = "0006"
branch_labels = None
depends_on = None


def upgrade():
    op.create_table(
        "leave_types",
        sa.Column("id", sa.String(36), primary_key=True),
        sa.Column(
            "branch_id", sa.String(36), sa.ForeignKey("branches.id"), nullable=False
        ),
        sa.Column("name", sa.String(80), nullable=False),
        sa.Column("paid", sa.Boolean(), nullable=False),
        sa.Column("annual_minutes", sa.Integer()),
        sa.Column("active", sa.Boolean(), nullable=False),
        sa.Column("version", sa.Integer(), nullable=False),
        sa.UniqueConstraint("branch_id", "name"),
        sa.CheckConstraint("annual_minutes IS NULL OR annual_minutes >= 0"),
    )
    op.create_index("ix_leave_types_branch_id", "leave_types", ["branch_id"])
    op.create_table(
        "leave_requests",
        sa.Column("id", sa.String(36), primary_key=True),
        sa.Column(
            "branch_id", sa.String(36), sa.ForeignKey("branches.id"), nullable=False
        ),
        sa.Column(
            "employee_id", sa.String(36), sa.ForeignKey("employees.id"), nullable=False
        ),
        sa.Column(
            "type_id", sa.String(36), sa.ForeignKey("leave_types.id"), nullable=False
        ),
        sa.Column("start_at", sa.DateTime(timezone=True), nullable=False),
        sa.Column("end_at", sa.DateTime(timezone=True), nullable=False),
        sa.Column("minutes", sa.Integer(), nullable=False),
        sa.Column("year", sa.Integer(), nullable=False),
        sa.Column("paid", sa.Boolean(), nullable=False),
        sa.Column("reason", sa.String(500), nullable=False),
        sa.Column("status", sa.String(20), nullable=False),
        sa.Column("version", sa.Integer(), nullable=False),
        sa.Column("decided_by", sa.String(36), sa.ForeignKey("users.id")),
        sa.Column("decision_reason", sa.String(500), nullable=False),
        sa.Column("created_at", sa.DateTime(timezone=True), nullable=False),
        sa.CheckConstraint("end_at > start_at AND minutes > 0"),
        sa.CheckConstraint("status in ('pending','approved','rejected','cancelled')"),
    )
    op.create_index("ix_leave_requests_branch_id", "leave_requests", ["branch_id"])
    op.create_index("ix_leave_requests_employee_id", "leave_requests", ["employee_id"])


def downgrade():
    op.drop_table("leave_requests")
    op.drop_table("leave_types")
