"""Immutable platform service fee ledger, never tenant payroll revenue."""

from alembic import op
import sqlalchemy as sa

revision = "0058"
down_revision = "0057"
branch_labels = depends_on = None


def upgrade():
    op.create_table(
        "platform_service_receipts",
        sa.Column("id", sa.String(36), primary_key=True),
        sa.Column(
            "organization_id",
            sa.String(36),
            sa.ForeignKey("organizations.id"),
            nullable=False,
        ),
        sa.Column("actor_id", sa.String(36), sa.ForeignKey("users.id"), nullable=False),
        sa.Column("amount_vnd", sa.Integer, nullable=False),
        sa.Column("reference", sa.String(100), nullable=False, unique=True),
        sa.Column("note", sa.Text, nullable=False),
        sa.Column("received_at", sa.DateTime(timezone=True), nullable=False),
        sa.Column("created_at", sa.DateTime(timezone=True), nullable=False),
        sa.Column(
            "reversal_of",
            sa.String(36),
            sa.ForeignKey("platform_service_receipts.id"),
            unique=True,
        ),
        sa.CheckConstraint("amount_vnd != 0 AND abs(amount_vnd::bigint) <= 2000000000"),
        sa.CheckConstraint(
            "(amount_vnd > 0 AND reversal_of IS NULL) OR (amount_vnd < 0 AND reversal_of IS NOT NULL)"
        ),
    )
    op.execute(
        "CREATE TRIGGER immutable_platform_history BEFORE UPDATE OR DELETE ON platform_service_receipts FOR EACH ROW EXECUTE FUNCTION reject_platform_history_mutation()"
    )
    op.execute(
        "DO $$ BEGIN IF EXISTS(SELECT 1 FROM pg_roles WHERE rolname='khub_app') THEN GRANT SELECT,INSERT ON platform_service_receipts TO khub_app; END IF; END $$"
    )


def downgrade():
    op.drop_table("platform_service_receipts")
