"""Enforce group visibility and grant runtime access to group settings."""

from alembic import op

revision = "0050"
down_revision = "0049"
branch_labels = depends_on = None


def upgrade():
    op.create_check_constraint(
        "ck_staff_conversations_privacy",
        "staff_conversations",
        "privacy = 'private' OR (privacy = 'public' AND direct_key IS NULL)",
    )
    op.execute("""
        DO $$
        BEGIN
            IF EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'khub_app') THEN
                GRANT UPDATE (privacy, avatar_url) ON staff_conversations TO khub_app;
            END IF;
        END $$;
    """)


def downgrade():
    op.drop_constraint(
        "ck_staff_conversations_privacy", "staff_conversations", type_="check"
    )
