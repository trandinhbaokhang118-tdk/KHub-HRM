"""Departments, employment labels and reviewed profile changes."""

from alembic import op
import sqlalchemy as sa
from sqlalchemy.dialects.postgresql import JSONB

revision = "0011"
down_revision = "0010"
branch_labels = None
depends_on = None


def upgrade():
    op.create_table(
        "departments",
        sa.Column("id", sa.String(36), primary_key=True),
        sa.Column(
            "organization_id",
            sa.String(36),
            sa.ForeignKey("organizations.id"),
            nullable=False,
        ),
        sa.Column("name", sa.String(80), nullable=False),
        sa.Column("active", sa.Boolean, nullable=False),
        sa.Column("version", sa.Integer, nullable=False),
        sa.UniqueConstraint("organization_id", "name"),
    )
    op.create_index(
        "ix_departments_organization_id", "departments", ["organization_id"]
    )
    op.add_column("employees", sa.Column("department_id", sa.String(36)))
    op.create_foreign_key(
        "fk_employee_department", "employees", "departments", ["department_id"], ["id"]
    )
    op.add_column(
        "employees",
        sa.Column(
            "employment_status",
            sa.String(20),
            nullable=False,
            server_default="unspecified",
        ),
    )
    op.create_check_constraint(
        "ck_employee_employment_status",
        "employees",
        "employment_status in ('unspecified','probation','permanent','part_time')",
    )
    op.create_table(
        "profile_events",
        sa.Column("id", sa.String(36), primary_key=True),
        sa.Column(
            "branch_id", sa.String(36), sa.ForeignKey("branches.id"), nullable=False
        ),
        sa.Column(
            "employee_id", sa.String(36), sa.ForeignKey("employees.id"), nullable=False
        ),
        sa.Column("actor_id", sa.String(36), sa.ForeignKey("users.id"), nullable=False),
        sa.Column("before", JSONB, nullable=False),
        sa.Column("after", JSONB, nullable=False),
        sa.Column("reason", sa.String(500), nullable=False),
        sa.Column("created_at", sa.DateTime(timezone=True), nullable=False),
    )
    op.create_index("ix_profile_events_branch_id", "profile_events", ["branch_id"])
    op.create_index("ix_profile_events_employee_id", "profile_events", ["employee_id"])
    op.create_table(
        "profile_requests",
        sa.Column("id", sa.String(36), primary_key=True),
        sa.Column(
            "branch_id", sa.String(36), sa.ForeignKey("branches.id"), nullable=False
        ),
        sa.Column(
            "employee_id", sa.String(36), sa.ForeignKey("employees.id"), nullable=False
        ),
        sa.Column("name", sa.String(120), nullable=False),
        sa.Column("employee_version", sa.Integer, nullable=False),
        sa.Column("reason", sa.String(500), nullable=False),
        sa.Column("status", sa.String(20), nullable=False),
        sa.Column("version", sa.Integer, nullable=False),
        sa.Column("decision_reason", sa.String(500), nullable=False),
        sa.Column("decided_by", sa.String(36), sa.ForeignKey("users.id")),
        sa.Column("created_at", sa.DateTime(timezone=True), nullable=False),
        sa.CheckConstraint("status in ('pending','approved','rejected','cancelled')"),
    )
    op.create_index("ix_profile_requests_branch_id", "profile_requests", ["branch_id"])
    op.create_index(
        "uq_pending_profile_request",
        "profile_requests",
        ["employee_id"],
        unique=True,
        postgresql_where=sa.text("status='pending'"),
    )


def downgrade():
    op.drop_table("profile_requests")
    op.drop_table("profile_events")
    op.drop_constraint("ck_employee_employment_status", "employees", type_="check")
    op.drop_column("employees", "employment_status")
    op.drop_constraint("fk_employee_department", "employees", type_="foreignkey")
    op.drop_column("employees", "department_id")
    op.drop_table("departments")
