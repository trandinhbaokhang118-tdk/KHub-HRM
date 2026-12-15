"""Brand referral credit and order cancellation."""

from alembic import op
import sqlalchemy as sa

revision = "0078"
down_revision = "0077"
branch_labels = depends_on = None


def upgrade():
    op.add_column("branches", sa.Column("referral_code", sa.String(12), unique=True))
    op.add_column(
        "subscription_orders", sa.Column("cancelled_at", sa.DateTime(timezone=True))
    )
    op.create_table(
        "referrals",
        sa.Column(
            "customer_id", sa.String(36), sa.ForeignKey("users.id"), primary_key=True
        ),
        sa.Column(
            "branch_id",
            sa.String(36),
            sa.ForeignKey("branches.id"),
            nullable=False,
            index=True,
        ),
        sa.Column("owner_id", sa.String(36), sa.ForeignKey("users.id"), nullable=False),
        sa.Column("created_at", sa.DateTime(timezone=True), nullable=False),
        sa.Column("earned_at", sa.DateTime(timezone=True)),
        sa.Column("applied_at", sa.DateTime(timezone=True)),
        sa.CheckConstraint("customer_id <> owner_id"),
    )


def downgrade():
    op.drop_table("referrals")
    op.drop_column("subscription_orders", "cancelled_at")
    op.drop_column("branches", "referral_code")
