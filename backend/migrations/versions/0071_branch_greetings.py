"""Versioned employee home greeting per branch."""

from alembic import op
import sqlalchemy as sa

revision = "0071"
down_revision = "0070"
branch_labels = depends_on = None


def upgrade():
    op.create_table(
        "branch_greetings",
        sa.Column(
            "branch_id", sa.String(36), sa.ForeignKey("branches.id"), primary_key=True
        ),
        sa.Column("message", sa.String(80), nullable=False),
        sa.Column("version", sa.Integer(), nullable=False),
        sa.CheckConstraint("char_length(message) BETWEEN 1 AND 80"),
    )


def downgrade():
    op.drop_table("branch_greetings")
