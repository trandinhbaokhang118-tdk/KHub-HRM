"""Account session display metadata; historical sessions remain unknown."""

from alembic import op
import sqlalchemy as sa

revision = "0035"
down_revision = "0034"
branch_labels = depends_on = None


def upgrade():
    op.add_column(
        "auth_sessions", sa.Column("user_agent", sa.String(500), nullable=True)
    )
    op.add_column(
        "auth_sessions",
        sa.Column("created_at", sa.DateTime(timezone=True), nullable=True),
    )


def downgrade():
    op.drop_column("auth_sessions", "created_at")
    op.drop_column("auth_sessions", "user_agent")
