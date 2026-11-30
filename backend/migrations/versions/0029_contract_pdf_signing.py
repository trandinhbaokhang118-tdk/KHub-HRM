"""Branch-owned encrypted PKCS12 and immutable signed PDF artifacts."""

from alembic import op
import sqlalchemy as sa

revision = "0029"
down_revision = "0028"
branch_labels = depends_on = None


def upgrade():
    op.create_table(
        "branch_signing_certificates",
        sa.Column(
            "branch_id", sa.String(36), sa.ForeignKey("branches.id"), primary_key=True
        ),
        sa.Column("encrypted_bundle", sa.LargeBinary()),
        sa.Column("fingerprint", sa.String(64), nullable=False),
        sa.Column("subject", sa.String(500), nullable=False),
        sa.Column("not_after", sa.DateTime(timezone=True), nullable=False),
        sa.Column("version", sa.Integer(), nullable=False),
        sa.Column(
            "updated_by", sa.String(36), sa.ForeignKey("users.id"), nullable=False
        ),
    )
    op.create_table(
        "signed_contract_pdfs",
        sa.Column(
            "revision_id",
            sa.String(36),
            sa.ForeignKey("contract_revisions.id"),
            primary_key=True,
        ),
        sa.Column(
            "branch_id", sa.String(36), sa.ForeignKey("branches.id"), nullable=False
        ),
        sa.Column("actor_id", sa.String(36), sa.ForeignKey("users.id"), nullable=False),
        sa.Column("certificate_fingerprint", sa.String(64), nullable=False),
        sa.Column("sha256", sa.String(64), nullable=False),
        sa.Column("data", sa.LargeBinary(), nullable=False),
        sa.Column("created_at", sa.DateTime(timezone=True), nullable=False),
        sa.CheckConstraint("octet_length(data) <= 5000000"),
    )
    op.create_index(
        "ix_signed_contract_pdfs_branch_id", "signed_contract_pdfs", ["branch_id"]
    )
    op.execute("""CREATE FUNCTION guard_signed_contract_pdf() RETURNS trigger LANGUAGE plpgsql AS $$ BEGIN
      IF TG_OP<>'INSERT' THEN RAISE EXCEPTION 'Signed PDF immutable' USING ERRCODE='23514'; END IF;
      IF NOT EXISTS(SELECT 1 FROM contract_revisions r JOIN employment_contracts c ON c.id=r.contract_id JOIN contract_events e ON e.contract_id=c.id AND e.revision=r.revision AND e.action='publish' WHERE r.id=NEW.revision_id AND c.branch_id=NEW.branch_id) THEN RAISE EXCEPTION 'Published revision and branch required' USING ERRCODE='23514'; END IF;
      RETURN NEW; END $$""")
    op.execute(
        "CREATE TRIGGER signed_pdf_guard BEFORE INSERT OR UPDATE OR DELETE ON signed_contract_pdfs FOR EACH ROW EXECUTE FUNCTION guard_signed_contract_pdf()"
    )


def downgrade():
    op.drop_table("signed_contract_pdfs")
    op.drop_table("branch_signing_certificates")
    op.execute("DROP FUNCTION guard_signed_contract_pdf()")
