"""Bounded private attachments, immutable identity and auditable erasure."""

from alembic import op
import sqlalchemy as sa

revision = "0028"
down_revision = "0027"
branch_labels = depends_on = None


def upgrade():
    op.create_table(
        "private_files",
        sa.Column("id", sa.String(36), primary_key=True),
        sa.Column(
            "branch_id", sa.String(36), sa.ForeignKey("branches.id"), nullable=False
        ),
        sa.Column(
            "employee_id", sa.String(36), sa.ForeignKey("employees.id"), nullable=False
        ),
        sa.Column("task_id", sa.String(36), sa.ForeignKey("staff_tasks.id")),
        sa.Column(
            "contract_revision_id",
            sa.String(36),
            sa.ForeignKey("contract_revisions.id"),
        ),
        sa.Column(
            "created_by", sa.String(36), sa.ForeignKey("users.id"), nullable=False
        ),
        sa.Column("name", sa.String(160), nullable=False),
        sa.Column("mime", sa.String(80), nullable=False),
        sa.Column("size", sa.Integer(), nullable=False),
        sa.Column("sha256", sa.String(64), nullable=False),
        sa.Column("data", sa.LargeBinary()),
        sa.Column("version", sa.Integer(), nullable=False),
        sa.Column("created_at", sa.DateTime(timezone=True), nullable=False),
        sa.Column("expires_at", sa.DateTime(timezone=True), nullable=False),
        sa.Column("deleted_at", sa.DateTime(timezone=True)),
        sa.CheckConstraint(
            "(task_id IS NOT NULL) <> (contract_revision_id IS NOT NULL)"
        ),
        sa.CheckConstraint("size > 0 AND size <= 700000 AND version >= 1"),
        sa.CheckConstraint("(data IS NULL) = (deleted_at IS NOT NULL)"),
    )
    for column in ("branch_id", "task_id", "contract_revision_id", "expires_at"):
        op.create_index("ix_private_files_" + column, "private_files", [column])
    op.execute("""CREATE FUNCTION guard_private_file() RETURNS trigger LANGUAGE plpgsql AS $$ BEGIN
      IF TG_OP='DELETE' THEN RAISE EXCEPTION 'Erase payload, retain audit metadata' USING ERRCODE='23514'; END IF;
      IF TG_OP='UPDATE' THEN
        IF NEW.id<>OLD.id OR NEW.branch_id<>OLD.branch_id OR NEW.employee_id<>OLD.employee_id OR NEW.task_id IS DISTINCT FROM OLD.task_id OR NEW.contract_revision_id IS DISTINCT FROM OLD.contract_revision_id OR NEW.sha256<>OLD.sha256 OR NEW.name<>OLD.name OR NEW.mime<>OLD.mime OR NEW.size<>OLD.size OR NEW.created_by<>OLD.created_by OR NEW.created_at<>OLD.created_at OR NEW.expires_at<>OLD.expires_at OR OLD.deleted_at IS NOT NULL OR NEW.data IS NOT NULL OR NEW.deleted_at IS NULL OR NEW.version<>OLD.version+1 THEN RAISE EXCEPTION 'Private file content and identity immutable' USING ERRCODE='23514'; END IF;
      ELSE
        IF NOT EXISTS(SELECT 1 FROM employees WHERE id=NEW.employee_id AND branch_id=NEW.branch_id) OR (NEW.task_id IS NOT NULL AND NOT EXISTS(SELECT 1 FROM staff_tasks WHERE id=NEW.task_id AND branch_id=NEW.branch_id AND employee_id=NEW.employee_id)) OR (NEW.contract_revision_id IS NOT NULL AND NOT EXISTS(SELECT 1 FROM contract_revisions r JOIN employment_contracts c ON c.id=r.contract_id WHERE r.id=NEW.contract_revision_id AND c.branch_id=NEW.branch_id AND c.employee_id=NEW.employee_id)) THEN RAISE EXCEPTION 'Private file object scope invalid' USING ERRCODE='23514'; END IF;
      END IF; RETURN NEW; END $$""")
    op.execute(
        "CREATE TRIGGER private_file_guard BEFORE INSERT OR UPDATE OR DELETE ON private_files FOR EACH ROW EXECUTE FUNCTION guard_private_file()"
    )


def downgrade():
    op.drop_table("private_files")
    op.execute("DROP FUNCTION guard_private_file()")
