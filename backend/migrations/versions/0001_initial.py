"""Initial Ca Moc schema and active interval exclusion.

Revision ID: 0001
"""

from alembic import op
from pathlib import Path

revision = "0001"
down_revision = None
branch_labels = None
depends_on = None


def upgrade():
    sql = Path(__file__).with_name("0001_schema.sql").read_text(encoding="utf-8")
    for statement in sql.split(";"):
        if statement.strip():
            op.execute(statement)


def downgrade():
    raise RuntimeError(
        "Initial downgrade destroys data; restore a verified backup into a separate database instead."
    )
