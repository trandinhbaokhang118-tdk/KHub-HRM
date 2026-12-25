"""Individual requests for shifts, distinct from weekly registration."""

from alembic import op
import sqlalchemy as sa

revision = "0101"
down_revision = "0100"
branch_labels = None
depends_on = None


def upgrade():
    op.create_table(
        "shift_requests",
        sa.Column("id", sa.String(36), primary_key=True),
        sa.Column(
            "branch_id", sa.String(36), sa.ForeignKey("branches.id"), nullable=False
        ),
        sa.Column(
            "employee_id", sa.String(36), sa.ForeignKey("employees.id"), nullable=False
        ),
        # Historical requests survive replacement of a draft's requirements.
        sa.Column("requirement_id", sa.String(36)),
        sa.Column("label", sa.String(170), nullable=False),
        sa.Column("start_at", sa.DateTime(timezone=True), nullable=False),
        sa.Column("end_at", sa.DateTime(timezone=True), nullable=False),
        sa.Column("note", sa.String(300), nullable=False),
        sa.Column("status", sa.String(16), nullable=False),
        sa.Column("created_at", sa.DateTime(timezone=True), nullable=False),
        sa.CheckConstraint("end_at > start_at"),
        sa.CheckConstraint("status IN ('pending','approved','rejected')"),
    )
    op.create_index(
        "ix_shift_request_branch_time", "shift_requests", ["branch_id", "start_at"]
    )


def downgrade():
    op.drop_table("shift_requests")
