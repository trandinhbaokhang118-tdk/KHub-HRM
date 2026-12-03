"""Keep explicitly reviewed overtime terms with immutable approved work."""

from alembic import op
import sqlalchemy as sa
from sqlalchemy.dialects import postgresql

revision = "0061"
down_revision = "0060"
branch_labels = depends_on = None


def upgrade():
    op.add_column(
        "approved_work", sa.Column("overtime", postgresql.JSONB(), nullable=True)
    )
    op.create_check_constraint(
        "approved_work_overtime_valid",
        "approved_work",
        "overtime IS NULL OR (jsonb_typeof(overtime) = 'object' AND overtime ?& ARRAY['pay_type','percent','taxable'] AND overtime->>'pay_type' = 'percentage' AND jsonb_typeof(overtime->'percent') = 'number' AND (overtime->>'percent')::numeric BETWEEN 1 AND 1000 AND jsonb_typeof(overtime->'taxable') = 'boolean')",
    )


def downgrade():
    op.drop_constraint("approved_work_overtime_valid", "approved_work", type_="check")
    op.drop_column("approved_work", "overtime")
