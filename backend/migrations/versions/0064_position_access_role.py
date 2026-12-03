"""Link position catalogs to explicit delegated permission templates."""

from alembic import op
import sqlalchemy as sa

revision = "0064"
down_revision = "0063"
branch_labels = depends_on = None


def upgrade():
    op.add_column(
        "catalog_entries",
        sa.Column(
            "web_access", sa.Boolean(), nullable=False, server_default=sa.false()
        ),
    )
    op.add_column(
        "catalog_entries", sa.Column("access_role_id", sa.String(36), nullable=True)
    )
    op.create_foreign_key(
        "fk_catalog_access_role",
        "catalog_entries",
        "branch_access_roles",
        ["access_role_id"],
        ["id"],
    )
    op.create_unique_constraint(
        "uq_catalog_access_role", "catalog_entries", ["access_role_id"]
    )


def downgrade():
    op.drop_column("catalog_entries", "web_access")
    op.drop_constraint("uq_catalog_access_role", "catalog_entries", type_="unique")
    op.drop_constraint("fk_catalog_access_role", "catalog_entries", type_="foreignkey")
    op.drop_column("catalog_entries", "access_role_id")
