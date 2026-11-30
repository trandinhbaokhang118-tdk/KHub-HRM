"""Scoped workforce classification linked to employee profiles."""

from alembic import op
import sqlalchemy as sa

revision = "0026"
down_revision = "0025"
branch_labels = None
depends_on = None


def upgrade():
    op.create_table(
        "catalog_entries",
        sa.Column("id", sa.String(36), primary_key=True),
        sa.Column(
            "branch_id", sa.String(36), sa.ForeignKey("branches.id"), nullable=False
        ),
        sa.Column("kind", sa.String(16), nullable=False),
        sa.Column("name", sa.String(80), nullable=False),
        sa.Column("description", sa.String(1000), nullable=False),
        sa.Column("active", sa.Boolean(), nullable=False),
        sa.Column("version", sa.Integer(), nullable=False),
        sa.UniqueConstraint("branch_id", "kind", "name"),
        sa.CheckConstraint("kind in ('position','level','area')"),
    )
    op.create_index("ix_catalog_entries_branch_id", "catalog_entries", ["branch_id"])
    op.execute(
        "CREATE UNIQUE INDEX uq_catalog_casefold ON catalog_entries(branch_id,kind,lower(name))"
    )
    for name in ("position_id", "level_id", "area_id"):
        op.add_column(
            "employees",
            sa.Column(
                name,
                sa.String(36),
                sa.ForeignKey("catalog_entries.id", name="fk_employee_catalog_" + name),
            ),
        )
    op.execute("""CREATE FUNCTION validate_employee_catalog() RETURNS trigger LANGUAGE plpgsql AS $$
    BEGIN
      IF NEW.position_id IS NOT NULL AND NOT EXISTS (SELECT 1 FROM catalog_entries WHERE id=NEW.position_id AND branch_id=NEW.branch_id AND kind='position') THEN RAISE EXCEPTION 'Invalid employee position scope' USING ERRCODE='23514'; END IF;
      IF NEW.level_id IS NOT NULL AND NOT EXISTS (SELECT 1 FROM catalog_entries WHERE id=NEW.level_id AND branch_id=NEW.branch_id AND kind='level') THEN RAISE EXCEPTION 'Invalid employee level scope' USING ERRCODE='23514'; END IF;
      IF NEW.area_id IS NOT NULL AND NOT EXISTS (SELECT 1 FROM catalog_entries WHERE id=NEW.area_id AND branch_id=NEW.branch_id AND kind='area') THEN RAISE EXCEPTION 'Invalid employee area scope' USING ERRCODE='23514'; END IF;
      RETURN NEW;
    END $$""")
    op.execute(
        "CREATE TRIGGER employee_catalog_scope BEFORE INSERT OR UPDATE ON employees FOR EACH ROW EXECUTE FUNCTION validate_employee_catalog()"
    )


def downgrade():
    op.execute("DROP TRIGGER employee_catalog_scope ON employees")
    op.execute("DROP FUNCTION validate_employee_catalog()")
    for name in ("position_id", "level_id", "area_id"):
        op.drop_column("employees", name)
    op.drop_table("catalog_entries")
