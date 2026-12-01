"""add group privacy and avatar"""

from alembic import op
import sqlalchemy as sa

revision = "0049"
down_revision = "0048"
branch_labels = None
depends_on = None


def upgrade():
    op.add_column(
        "staff_conversations",
        sa.Column(
            "privacy", sa.String(length=12), nullable=False, server_default="private"
        ),
    )
    op.add_column(
        "staff_conversations", sa.Column("avatar_url", sa.Text(), nullable=True)
    )


def downgrade():
    op.drop_column("staff_conversations", "avatar_url")
    op.drop_column("staff_conversations", "privacy")
