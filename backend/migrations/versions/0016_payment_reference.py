"""A receipt cannot be recorded twice under a different retry key."""

from alembic import op

revision = "0016"
down_revision = "0015"
branch_labels = None
depends_on = None


def upgrade():
    op.create_unique_constraint(
        "uq_payroll_payment_receipt",
        "payroll_payments",
        ["payroll_id", "method", "reference"],
    )


def downgrade():
    op.drop_constraint("uq_payroll_payment_receipt", "payroll_payments", type_="unique")
