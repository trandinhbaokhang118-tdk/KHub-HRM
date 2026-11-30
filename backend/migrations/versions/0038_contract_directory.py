"""Contract identifiers, immutable revision fields and scoped import template."""

from alembic import op
import sqlalchemy as sa
from sqlalchemy.dialects import postgresql

revision = "0038"
down_revision = "0037"
branch_labels = depends_on = None


def upgrade():
    op.add_column("employment_contracts", sa.Column("code", sa.String(80)))
    op.create_unique_constraint(
        "uq_contract_branch_code", "employment_contracts", ["branch_id", "code"]
    )
    op.add_column(
        "contract_revisions",
        sa.Column(
            "details",
            postgresql.JSONB(),
            nullable=False,
            server_default=sa.text("'{}'::jsonb"),
        ),
    )
    op.create_table(
        "contract_import_templates",
        sa.Column(
            "branch_id", sa.String(36), sa.ForeignKey("branches.id"), primary_key=True
        ),
        sa.Column("data", sa.LargeBinary(), nullable=False),
        sa.Column("sha256", sa.String(64), nullable=False),
    )


def downgrade():
    op.drop_table("contract_import_templates")
    op.drop_column("contract_revisions", "details")
    op.drop_constraint(
        "uq_contract_branch_code", "employment_contracts", type_="unique"
    )
    op.drop_column("employment_contracts", "code")
