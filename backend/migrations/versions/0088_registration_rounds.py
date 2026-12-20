"""Supplementary weekly registration rounds, preserving original receipts."""

from alembic import op
import sqlalchemy as sa
from sqlalchemy.dialects.postgresql import JSONB

revision = "0088"
down_revision = "0087"
branch_labels = depends_on = None


def upgrade():
    op.add_column(
        "registration_reviews",
        sa.Column("warnings", JSONB, nullable=False, server_default="[]"),
    )
    op.create_table(
        "registration_rounds",
        sa.Column(
            "period_id",
            sa.String(36),
            sa.ForeignKey("registration_reviews.period_id"),
            primary_key=True,
        ),
        sa.Column("number", sa.Integer(), primary_key=True),
        sa.Column(
            "opened_by", sa.String(36), sa.ForeignKey("users.id"), nullable=False
        ),
        sa.Column("opened_at", sa.DateTime(timezone=True), nullable=False),
        sa.Column("deadline", sa.DateTime(timezone=True), nullable=False),
        sa.Column("actor_id", sa.String(36), sa.ForeignKey("users.id")),
        sa.Column("closed_at", sa.DateTime(timezone=True)),
        sa.Column("warnings", JSONB, nullable=False, server_default="[]"),
        sa.Column("snapshot", JSONB(none_as_null=True)),
        sa.CheckConstraint("number > 1 AND deadline > opened_at"),
        sa.CheckConstraint("(closed_at IS NULL) = (snapshot IS NULL)"),
    )
    op.create_index(
        "one_pending_registration_round",
        "registration_rounds",
        ["period_id"],
        unique=True,
        postgresql_where=sa.text("closed_at IS NULL"),
    )
    op.execute("GRANT SELECT, INSERT, UPDATE ON registration_rounds TO khub_app")


def downgrade():
    op.drop_column("registration_reviews", "warnings")
    op.drop_table("registration_rounds")
