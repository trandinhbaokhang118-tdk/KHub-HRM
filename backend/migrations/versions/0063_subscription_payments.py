"""SePay orders and environment-isolated branch subscriptions."""

from alembic import op
import sqlalchemy as sa

revision = "0063"
down_revision = "0062"
branch_labels = depends_on = None


def upgrade():
    op.create_table(
        "subscription_orders",
        sa.Column("id", sa.String(36), primary_key=True),
        sa.Column(
            "branch_id", sa.String(36), sa.ForeignKey("branches.id"), nullable=False
        ),
        sa.Column(
            "created_by", sa.String(36), sa.ForeignKey("users.id"), nullable=False
        ),
        sa.Column("idempotency_key", sa.String(100), nullable=False),
        sa.Column("plan_code", sa.String(10), nullable=False),
        sa.Column("plan_name", sa.String(30), nullable=False),
        sa.Column("months", sa.Integer(), nullable=False),
        sa.Column("amount_vnd", sa.BigInteger(), nullable=False),
        sa.Column("method", sa.String(30), nullable=False),
        sa.Column("environment", sa.String(12), nullable=False),
        sa.Column("merchant_id", sa.String(120), nullable=False),
        sa.Column("status", sa.String(20), nullable=False),
        sa.Column("provider_transaction_id", sa.String(120)),
        sa.Column("created_at", sa.DateTime(timezone=True), nullable=False),
        sa.Column("expires_at", sa.DateTime(timezone=True), nullable=False),
        sa.Column("paid_at", sa.DateTime(timezone=True)),
        sa.Column("service_expires_at", sa.DateTime(timezone=True)),
        sa.UniqueConstraint("branch_id", "idempotency_key"),
        sa.UniqueConstraint("environment", "provider_transaction_id"),
        sa.CheckConstraint("amount_vnd > 0 AND months IN (1,3,6,12)"),
        sa.CheckConstraint("status IN ('pending','paid','review_required')"),
        sa.CheckConstraint("environment IN ('sandbox','production')"),
        sa.CheckConstraint("method IN ('BANK_TRANSFER','CARD')"),
    )
    op.create_index(
        "ix_subscription_orders_branch_id", "subscription_orders", ["branch_id"]
    )
    op.create_table(
        "branch_subscriptions",
        sa.Column(
            "branch_id", sa.String(36), sa.ForeignKey("branches.id"), primary_key=True
        ),
        sa.Column("environment", sa.String(12), primary_key=True),
        sa.Column("plan_code", sa.String(10), nullable=False),
        sa.Column("expires_at", sa.DateTime(timezone=True), nullable=False),
        sa.CheckConstraint("environment IN ('sandbox','production')"),
    )
    op.execute(
        "GRANT SELECT, INSERT, UPDATE ON subscription_orders, branch_subscriptions TO khub_app"
    )


def downgrade():
    op.drop_table("branch_subscriptions")
    op.drop_table("subscription_orders")
