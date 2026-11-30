"""Explicit monthly wage agreements; existing hourly agreements remain unchanged."""

from alembic import op
import sqlalchemy as sa

revision = "0032"
down_revision = "0031"
branch_labels = depends_on = None


def upgrade():
    op.add_column(
        "wage_rates", sa.Column("monthly_vnd", sa.BigInteger(), nullable=True)
    )
    op.alter_column("wage_rates", "hourly_vnd", nullable=True)
    op.create_check_constraint(
        "ck_wage_basis",
        "wage_rates",
        "(hourly_vnd IS NOT NULL AND monthly_vnd IS NULL) OR (hourly_vnd IS NULL AND monthly_vnd BETWEEN 1 AND 1000000000000)",
    )


def downgrade():
    raise RuntimeError(
        "Không tự hạ migration chứa thỏa thuận lương tháng; cần backup và chuyển đổi có đối soát."
    )
