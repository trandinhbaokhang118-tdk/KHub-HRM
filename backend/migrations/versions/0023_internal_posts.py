"""Private internal content, immutable versions and reading acknowledgements."""

from alembic import op
import sqlalchemy as sa

revision = "0023"
down_revision = "0022"
branch_labels = None
depends_on = None


def ident():
    return sa.Column("id", sa.String(36), primary_key=True)


def ref(name, table, **kwargs):
    return sa.Column(
        name, sa.String(36), sa.ForeignKey(table + ".id"), nullable=False, **kwargs
    )


def upgrade():
    op.create_table(
        "internal_posts",
        ident(),
        ref("branch_id", "branches"),
        sa.Column("kind", sa.String(20), nullable=False),
        sa.Column("latest_revision", sa.Integer(), nullable=False),
        sa.Column("active_revision", sa.Integer()),
        sa.Column("archived", sa.Boolean(), nullable=False),
        sa.Column("version", sa.Integer(), nullable=False),
        sa.Column("created_at", sa.DateTime(timezone=True), nullable=False),
        sa.CheckConstraint("kind in ('bulletin','policy')"),
    )
    op.create_index("ix_internal_posts_branch_id", "internal_posts", ["branch_id"])
    op.create_table(
        "internal_revisions",
        ident(),
        ref("post_id", "internal_posts"),
        sa.Column("revision", sa.Integer(), nullable=False),
        sa.Column("title", sa.String(120), nullable=False),
        sa.Column("body", sa.Text(), nullable=False),
        ref("actor_id", "users"),
        sa.Column("created_at", sa.DateTime(timezone=True), nullable=False),
        sa.UniqueConstraint("post_id", "revision"),
    )
    op.create_index("ix_internal_revisions_post_id", "internal_revisions", ["post_id"])
    op.create_table(
        "internal_publications",
        ident(),
        ref("revision_id", "internal_revisions", unique=True),
        ref("actor_id", "users"),
        sa.Column("created_at", sa.DateTime(timezone=True), nullable=False),
    )
    op.create_table(
        "internal_reads",
        ident(),
        ref("revision_id", "internal_revisions"),
        ref("user_id", "users"),
        sa.Column("created_at", sa.DateTime(timezone=True), nullable=False),
        sa.UniqueConstraint("revision_id", "user_id"),
    )
    op.create_index("ix_internal_reads_revision_id", "internal_reads", ["revision_id"])
    op.create_table(
        "internal_post_events",
        ident(),
        ref("post_id", "internal_posts"),
        sa.Column("revision", sa.Integer(), nullable=False),
        sa.Column("version", sa.Integer(), nullable=False),
        ref("actor_id", "users"),
        sa.Column("action", sa.String(20), nullable=False),
        sa.Column("reason", sa.String(500), nullable=False),
        sa.Column("created_at", sa.DateTime(timezone=True), nullable=False),
        sa.UniqueConstraint("post_id", "version"),
    )
    op.create_index(
        "ix_internal_post_events_post_id", "internal_post_events", ["post_id"]
    )
    op.execute(
        """CREATE FUNCTION reject_internal_content_change() RETURNS trigger LANGUAGE plpgsql AS $$ BEGIN RAISE EXCEPTION 'Internal content versions and receipts are immutable' USING ERRCODE = '23514'; END $$"""
    )
    for table in (
        "internal_revisions",
        "internal_publications",
        "internal_reads",
        "internal_post_events",
    ):
        op.execute(
            f"CREATE TRIGGER immutable_{table} BEFORE UPDATE OR DELETE ON {table} FOR EACH ROW EXECUTE FUNCTION reject_internal_content_change()"
        )


def downgrade():
    for table in (
        "internal_post_events",
        "internal_reads",
        "internal_publications",
        "internal_revisions",
        "internal_posts",
    ):
        op.drop_table(table)
    op.execute("DROP FUNCTION reject_internal_content_change()")
