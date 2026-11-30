"""Audited delegate capabilities and department-scoped grants."""

from alembic import op
import sqlalchemy as sa
from sqlalchemy.dialects.postgresql import JSONB

revision = "0027"
down_revision = "0026"
branch_labels = None
depends_on = None


def upgrade():
    op.create_table(
        "branch_access_roles",
        sa.Column("id", sa.String(36), primary_key=True),
        sa.Column(
            "branch_id", sa.String(36), sa.ForeignKey("branches.id"), nullable=False
        ),
        sa.Column("name", sa.String(80), nullable=False),
        sa.Column("description", sa.String(1000), nullable=False),
        sa.Column("permissions", JSONB(), nullable=False),
        sa.Column("active", sa.Boolean(), nullable=False),
        sa.Column("version", sa.Integer(), nullable=False),
        sa.UniqueConstraint("branch_id", "name"),
        sa.UniqueConstraint("id", "branch_id"),
        sa.CheckConstraint(
            "jsonb_typeof(permissions)='array' AND jsonb_array_length(permissions)<=40 AND version>0"
        ),
    )
    op.create_index(
        "ix_branch_access_roles_branch_id", "branch_access_roles", ["branch_id"]
    )
    op.execute(
        "CREATE UNIQUE INDEX uq_access_role_casefold ON branch_access_roles(branch_id,lower(name))"
    )
    op.create_table(
        "branch_access_grants",
        sa.Column("id", sa.String(36), primary_key=True),
        sa.Column(
            "branch_id", sa.String(36), sa.ForeignKey("branches.id"), nullable=False
        ),
        sa.Column(
            "role_id",
            sa.String(36),
            sa.ForeignKey("branch_access_roles.id"),
            nullable=False,
        ),
        sa.Column("user_id", sa.String(36), sa.ForeignKey("users.id"), nullable=False),
        sa.Column("department_id", sa.String(36), sa.ForeignKey("departments.id")),
        sa.Column("active", sa.Boolean(), nullable=False),
        sa.Column("version", sa.Integer(), nullable=False),
        sa.Column(
            "granted_by", sa.String(36), sa.ForeignKey("users.id"), nullable=False
        ),
        sa.Column("updated_at", sa.DateTime(timezone=True), nullable=False),
        sa.UniqueConstraint("branch_id", "role_id", "user_id", "department_id"),
        sa.CheckConstraint("version>0"),
    )
    for column in ("branch_id", "role_id", "user_id"):
        op.create_index(
            "ix_branch_access_grants_" + column, "branch_access_grants", [column]
        )
    op.create_index(
        "uq_access_grant_branch_scope",
        "branch_access_grants",
        ["branch_id", "role_id", "user_id"],
        unique=True,
        postgresql_where=sa.text("department_id IS NULL"),
    )
    op.create_table(
        "branch_access_events",
        sa.Column("id", sa.String(36), primary_key=True),
        sa.Column(
            "branch_id", sa.String(36), sa.ForeignKey("branches.id"), nullable=False
        ),
        sa.Column("entity_kind", sa.String(16), nullable=False),
        sa.Column("entity_id", sa.String(36), nullable=False),
        sa.Column("version", sa.Integer(), nullable=False),
        sa.Column("actor_id", sa.String(36), sa.ForeignKey("users.id"), nullable=False),
        sa.Column("reason", sa.String(500), nullable=False),
        sa.Column("snapshot", JSONB(), nullable=False),
        sa.Column("created_at", sa.DateTime(timezone=True), nullable=False),
        sa.UniqueConstraint("entity_kind", "entity_id", "version"),
        sa.CheckConstraint("entity_kind in ('role','grant')"),
    )
    for column in ("branch_id", "entity_id"):
        op.create_index(
            "ix_branch_access_events_" + column, "branch_access_events", [column]
        )
    op.execute("""CREATE FUNCTION guard_access_grant_scope() RETURNS trigger LANGUAGE plpgsql AS $$ BEGIN
      IF NOT EXISTS(SELECT 1 FROM branch_access_roles WHERE id=NEW.role_id AND branch_id=NEW.branch_id) THEN RAISE EXCEPTION 'Invalid role branch scope' USING ERRCODE='23514'; END IF;
      IF NEW.department_id IS NOT NULL AND NOT EXISTS(SELECT 1 FROM departments d JOIN branches b ON b.organization_id=d.organization_id WHERE d.id=NEW.department_id AND b.id=NEW.branch_id) THEN RAISE EXCEPTION 'Invalid department organization' USING ERRCODE='23514'; END IF;
      RETURN NEW;
    END $$""")
    op.execute(
        "CREATE TRIGGER access_grant_scope BEFORE INSERT OR UPDATE ON branch_access_grants FOR EACH ROW EXECUTE FUNCTION guard_access_grant_scope()"
    )
    op.execute("""CREATE FUNCTION immutable_access_identity() RETURNS trigger LANGUAGE plpgsql AS $$ BEGIN
      IF TG_OP='DELETE' OR NEW.id<>OLD.id OR NEW.branch_id<>OLD.branch_id THEN RAISE EXCEPTION 'Archive access records; do not change identity or scope' USING ERRCODE='23514'; END IF;
      IF TG_TABLE_NAME='branch_access_grants' THEN
        IF NEW.role_id<>OLD.role_id OR NEW.user_id<>OLD.user_id OR NEW.department_id IS DISTINCT FROM OLD.department_id THEN RAISE EXCEPTION 'Create a new grant for a different scope' USING ERRCODE='23514'; END IF;
      END IF;
      RETURN NEW;
    END $$""")
    for table in ("branch_access_roles", "branch_access_grants"):
        op.execute(
            f"CREATE TRIGGER access_identity BEFORE UPDATE OR DELETE ON {table} FOR EACH ROW EXECUTE FUNCTION immutable_access_identity()"
        )
    op.execute(
        """CREATE FUNCTION immutable_access_event() RETURNS trigger LANGUAGE plpgsql AS $$ BEGIN RAISE EXCEPTION 'Access events are immutable' USING ERRCODE='23514'; END $$"""
    )
    op.execute(
        "CREATE TRIGGER immutable_access_event BEFORE UPDATE OR DELETE ON branch_access_events FOR EACH ROW EXECUTE FUNCTION immutable_access_event()"
    )


def downgrade():
    for table in (
        "branch_access_events",
        "branch_access_grants",
        "branch_access_roles",
    ):
        op.drop_table(table)
    op.execute("DROP FUNCTION immutable_access_event()")
    op.execute("DROP FUNCTION immutable_access_identity()")
    op.execute("DROP FUNCTION guard_access_grant_scope()")
