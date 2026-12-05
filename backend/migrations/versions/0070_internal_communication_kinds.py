"""Separate news, announcements, messages and policies."""

from alembic import op

revision = "0070"
down_revision = "0069"
branch_labels = depends_on = None


def upgrade():
    op.drop_constraint("internal_posts_kind_check", "internal_posts", type_="check")
    op.create_check_constraint(
        "internal_posts_kind_check",
        "internal_posts",
        "kind in ('bulletin','announcement','message','policy')",
    )


def downgrade():
    # Preserve the content when returning to the previous two-category schema.
    op.execute(
        "UPDATE internal_posts SET kind='bulletin' WHERE kind IN ('announcement','message')"
    )
    op.drop_constraint("internal_posts_kind_check", "internal_posts", type_="check")
    op.create_check_constraint(
        "internal_posts_kind_check", "internal_posts", "kind in ('bulletin','policy')"
    )
