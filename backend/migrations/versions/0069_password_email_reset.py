"""Single-use email password reset challenges."""

from alembic import op
import sqlalchemy as sa

revision = "0069"
down_revision = "0068"
branch_labels = depends_on = None


def upgrade():
    op.create_table(
        "password_email_resets",
        sa.Column("id", sa.String(36), primary_key=True),
        sa.Column("email", sa.String(120), nullable=False, unique=True),
        sa.Column("user_id", sa.String(36), sa.ForeignKey("users.id")),
        sa.Column("challenge_hash", sa.String(64), nullable=False, unique=True),
        sa.Column("code_hash", sa.String(64), nullable=False),
        sa.Column("expires_at", sa.DateTime(timezone=True), nullable=False),
        sa.Column("sent_at", sa.DateTime(timezone=True), nullable=False),
        sa.Column("attempts", sa.Integer(), nullable=False),
        sa.Column("consumed_at", sa.DateTime(timezone=True)),
    )


def downgrade():
    op.drop_table("password_email_resets")
