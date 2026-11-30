"""Private contracts with immutable text revisions and publication events."""

from alembic import op
import sqlalchemy as sa

revision = "0021"
down_revision = "0020"
branch_labels = None
depends_on = None


def ident():
    return sa.Column("id", sa.String(36), primary_key=True)


def ref(name, table, nullable=False):
    return sa.Column(
        name, sa.String(36), sa.ForeignKey(table + ".id"), nullable=nullable
    )


def upgrade():
    op.create_table(
        "contract_templates",
        ident(),
        ref("branch_id", "branches"),
        sa.Column("kind", sa.String(20), nullable=False),
        sa.Column("active", sa.Boolean(), nullable=False),
        sa.Column("version", sa.Integer(), nullable=False),
        sa.CheckConstraint("kind in ('main','addendum')"),
    )
    op.create_index(
        "ix_contract_templates_branch_id", "contract_templates", ["branch_id"]
    )
    op.create_table(
        "contract_template_revisions",
        ident(),
        ref("template_id", "contract_templates"),
        sa.Column("revision", sa.Integer(), nullable=False),
        sa.Column("title", sa.String(120), nullable=False),
        sa.Column("body", sa.Text(), nullable=False),
        ref("actor_id", "users"),
        sa.Column("created_at", sa.DateTime(timezone=True), nullable=False),
        sa.UniqueConstraint("template_id", "revision"),
    )
    op.create_index(
        "ix_contract_template_revisions_template_id",
        "contract_template_revisions",
        ["template_id"],
    )
    op.create_table(
        "employment_contracts",
        ident(),
        ref("branch_id", "branches"),
        ref("employee_id", "employees"),
        sa.Column("kind", sa.String(20), nullable=False),
        ref("parent_id", "employment_contracts", True),
        sa.Column("latest_revision", sa.Integer(), nullable=False),
        sa.Column("active_revision", sa.Integer()),
        sa.Column("ended", sa.Boolean(), nullable=False),
        sa.Column("version", sa.Integer(), nullable=False),
        sa.Column("created_at", sa.DateTime(timezone=True), nullable=False),
        sa.CheckConstraint("kind in ('main','addendum')"),
        sa.CheckConstraint("(kind = 'addendum') = (parent_id IS NOT NULL)"),
    )
    for column in ("branch_id", "employee_id"):
        op.create_index(
            "ix_employment_contracts_" + column, "employment_contracts", [column]
        )
    op.create_table(
        "contract_revisions",
        ident(),
        ref("contract_id", "employment_contracts"),
        sa.Column("revision", sa.Integer(), nullable=False),
        ref("template_revision_id", "contract_template_revisions", True),
        sa.Column("title", sa.String(120), nullable=False),
        sa.Column("body", sa.Text(), nullable=False),
        sa.Column("start_at", sa.DateTime(timezone=True), nullable=False),
        sa.Column("end_at", sa.DateTime(timezone=True)),
        ref("actor_id", "users"),
        sa.Column("created_at", sa.DateTime(timezone=True), nullable=False),
        sa.UniqueConstraint("contract_id", "revision"),
        sa.CheckConstraint("end_at IS NULL OR end_at > start_at"),
    )
    op.create_index(
        "ix_contract_revisions_contract_id", "contract_revisions", ["contract_id"]
    )
    op.create_table(
        "contract_events",
        ident(),
        ref("contract_id", "employment_contracts"),
        sa.Column("revision", sa.Integer(), nullable=False),
        ref("actor_id", "users"),
        sa.Column("action", sa.String(20), nullable=False),
        sa.Column("reason", sa.String(500), nullable=False),
        sa.Column("version", sa.Integer(), nullable=False),
        sa.Column("created_at", sa.DateTime(timezone=True), nullable=False),
        sa.UniqueConstraint("contract_id", "version"),
    )
    op.create_index(
        "ix_contract_events_contract_id", "contract_events", ["contract_id"]
    )
    op.execute(
        """CREATE FUNCTION reject_contract_revision_change() RETURNS trigger LANGUAGE plpgsql AS $$ BEGIN RAISE EXCEPTION 'Contract revisions are immutable' USING ERRCODE = '23514'; END $$"""
    )
    for table in (
        "contract_revisions",
        "contract_template_revisions",
        "contract_events",
    ):
        op.execute(
            f"CREATE TRIGGER immutable_{table} BEFORE UPDATE OR DELETE ON {table} FOR EACH ROW EXECUTE FUNCTION reject_contract_revision_change()"
        )


def downgrade():
    for table in (
        "contract_events",
        "contract_revisions",
        "employment_contracts",
        "contract_template_revisions",
        "contract_templates",
    ):
        op.drop_table(table)
    op.execute("DROP FUNCTION reject_contract_revision_change()")
