"""Scoped recruitment pipeline and atomic employee conversion."""

from alembic import op
import sqlalchemy as sa

revision = "0020"
down_revision = "0019"
branch_labels = None
depends_on = None


def upgrade():
    op.create_table(
        "recruitment_channels",
        sa.Column("id", sa.String(36), primary_key=True),
        sa.Column(
            "branch_id", sa.String(36), sa.ForeignKey("branches.id"), nullable=False
        ),
        sa.Column("name", sa.String(80), nullable=False),
        sa.Column("active", sa.Boolean(), nullable=False),
        sa.Column("version", sa.Integer(), nullable=False),
        sa.UniqueConstraint("branch_id", "name"),
    )
    op.create_index(
        "ix_recruitment_channels_branch_id", "recruitment_channels", ["branch_id"]
    )
    op.create_table(
        "recruitment_posts",
        sa.Column("id", sa.String(36), primary_key=True),
        sa.Column(
            "branch_id", sa.String(36), sa.ForeignKey("branches.id"), nullable=False
        ),
        sa.Column("title", sa.String(120), nullable=False),
        sa.Column("position", sa.String(80), nullable=False),
        sa.Column("description", sa.Text(), nullable=False),
        sa.Column("slots", sa.Integer(), nullable=False),
        sa.Column("status", sa.String(20), nullable=False),
        sa.Column("version", sa.Integer(), nullable=False),
        sa.Column("created_at", sa.DateTime(timezone=True), nullable=False),
        sa.CheckConstraint("slots >= 1 AND slots <= 1000"),
        sa.CheckConstraint("status in ('draft','open','closed')"),
    )
    op.create_index(
        "ix_recruitment_posts_branch_id", "recruitment_posts", ["branch_id"]
    )
    op.create_table(
        "candidates",
        sa.Column("id", sa.String(36), primary_key=True),
        sa.Column(
            "branch_id", sa.String(36), sa.ForeignKey("branches.id"), nullable=False
        ),
        sa.Column(
            "post_id",
            sa.String(36),
            sa.ForeignKey("recruitment_posts.id"),
            nullable=False,
        ),
        sa.Column(
            "channel_id", sa.String(36), sa.ForeignKey("recruitment_channels.id")
        ),
        sa.Column("name", sa.String(120), nullable=False),
        sa.Column("email", sa.String(254)),
        sa.Column("notes", sa.Text(), nullable=False),
        sa.Column("status", sa.String(20), nullable=False),
        sa.Column(
            "employee_id", sa.String(36), sa.ForeignKey("employees.id"), unique=True
        ),
        sa.Column("version", sa.Integer(), nullable=False),
        sa.Column("created_at", sa.DateTime(timezone=True), nullable=False),
        sa.UniqueConstraint("post_id", "email"),
        sa.CheckConstraint(
            "status in ('applied','interview','offered','hired','rejected')"
        ),
        sa.CheckConstraint("(status = 'hired') = (employee_id IS NOT NULL)"),
    )
    op.create_index("ix_candidates_branch_id", "candidates", ["branch_id"])
    op.create_index("ix_candidates_post_id", "candidates", ["post_id"])
    op.create_table(
        "candidate_events",
        sa.Column("id", sa.String(36), primary_key=True),
        sa.Column(
            "candidate_id",
            sa.String(36),
            sa.ForeignKey("candidates.id"),
            nullable=False,
        ),
        sa.Column("actor_id", sa.String(36), sa.ForeignKey("users.id"), nullable=False),
        sa.Column("action", sa.String(20), nullable=False),
        sa.Column("reason", sa.String(500), nullable=False),
        sa.Column("version", sa.Integer(), nullable=False),
        sa.Column("created_at", sa.DateTime(timezone=True), nullable=False),
        sa.UniqueConstraint("candidate_id", "version"),
    )
    op.create_index(
        "ix_candidate_events_candidate_id", "candidate_events", ["candidate_id"]
    )


def downgrade():
    for table in (
        "candidate_events",
        "candidates",
        "recruitment_posts",
        "recruitment_channels",
    ):
        op.drop_table(table)
