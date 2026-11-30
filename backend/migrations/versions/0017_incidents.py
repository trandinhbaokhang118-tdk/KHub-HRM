"""Separate incident review and collection ledger; never deduct payroll."""

from alembic import op
import sqlalchemy as sa

revision = "0017"
down_revision = "0016"
branch_labels = None
depends_on = None


def upgrade():
    op.create_table(
        "incidents",
        sa.Column("id", sa.String(36), primary_key=True),
        sa.Column(
            "branch_id", sa.String(36), sa.ForeignKey("branches.id"), nullable=False
        ),
        sa.Column(
            "employee_id", sa.String(36), sa.ForeignKey("employees.id"), nullable=False
        ),
        sa.Column(
            "created_by", sa.String(36), sa.ForeignKey("users.id"), nullable=False
        ),
        sa.Column("title", sa.String(160), nullable=False),
        sa.Column("description", sa.Text, nullable=False),
        sa.Column("occurred_at", sa.DateTime(timezone=True), nullable=False),
        sa.Column("estimated_vnd", sa.BigInteger, nullable=False),
        sa.Column("verified_vnd", sa.BigInteger, nullable=False),
        sa.Column("agreed_vnd", sa.BigInteger, nullable=False),
        sa.Column("status", sa.String(32), nullable=False),
        sa.Column("version", sa.Integer, nullable=False),
        sa.Column("created_at", sa.DateTime(timezone=True), nullable=False),
        sa.CheckConstraint(
            "estimated_vnd >= 0 AND verified_vnd >= 0 AND agreed_vnd >= 0 AND agreed_vnd <= verified_vnd"
        ),
        sa.CheckConstraint(
            "status in ('reported','awaiting_response','responded','proposed','resolved','no_liability','disputed')"
        ),
    )
    op.create_index("ix_incidents_branch_id", "incidents", ["branch_id"])
    op.create_index("ix_incidents_employee_id", "incidents", ["employee_id"])
    op.create_table(
        "incident_events",
        sa.Column("id", sa.String(36), primary_key=True),
        sa.Column(
            "incident_id", sa.String(36), sa.ForeignKey("incidents.id"), nullable=False
        ),
        sa.Column("actor_id", sa.String(36), sa.ForeignKey("users.id"), nullable=False),
        sa.Column("action", sa.String(32), nullable=False),
        sa.Column("reason", sa.Text, nullable=False),
        sa.Column("version", sa.Integer, nullable=False),
        sa.Column("created_at", sa.DateTime(timezone=True), nullable=False),
        sa.UniqueConstraint("incident_id", "version"),
    )
    op.create_index(
        "ix_incident_events_incident_id", "incident_events", ["incident_id"]
    )
    op.create_table(
        "incident_collections",
        sa.Column("id", sa.String(36), primary_key=True),
        sa.Column(
            "incident_id", sa.String(36), sa.ForeignKey("incidents.id"), nullable=False
        ),
        sa.Column(
            "recorded_by", sa.String(36), sa.ForeignKey("users.id"), nullable=False
        ),
        sa.Column("amount_vnd", sa.BigInteger, nullable=False),
        sa.Column("reference", sa.String(120), nullable=False),
        sa.Column("idempotency_key", sa.String(80), nullable=False),
        sa.Column("created_at", sa.DateTime(timezone=True), nullable=False),
        sa.CheckConstraint("amount_vnd > 0"),
        sa.UniqueConstraint("incident_id", "reference"),
        sa.UniqueConstraint("incident_id", "idempotency_key"),
    )
    op.create_index(
        "ix_incident_collections_incident_id", "incident_collections", ["incident_id"]
    )
    op.execute(
        "CREATE FUNCTION protect_incident_ledger() RETURNS trigger LANGUAGE plpgsql AS $$ BEGIN RAISE EXCEPTION 'incident ledger is immutable'; END $$"
    )
    for table in ["incident_events", "incident_collections"]:
        op.execute(
            f"CREATE TRIGGER immutable_{table} BEFORE UPDATE OR DELETE ON {table} FOR EACH ROW EXECUTE FUNCTION protect_incident_ledger()"
        )
    op.execute("""CREATE FUNCTION check_incident_collection() RETURNS trigger LANGUAGE plpgsql AS $$
    DECLARE ceiling bigint; current_status text; already bigint;
    BEGIN
      SELECT agreed_vnd,status INTO ceiling,current_status FROM incidents WHERE id=NEW.incident_id FOR UPDATE;
      IF current_status <> 'resolved' THEN RAISE EXCEPTION 'incident not acknowledged'; END IF;
      SELECT coalesce(sum(amount_vnd),0) INTO already FROM incident_collections WHERE incident_id=NEW.incident_id;
      IF already + NEW.amount_vnd > ceiling THEN RAISE EXCEPTION 'incident collection exceeds balance'; END IF;
      RETURN NEW;
    END $$""")
    op.execute(
        "CREATE TRIGGER incident_collection_balance BEFORE INSERT ON incident_collections FOR EACH ROW EXECUTE FUNCTION check_incident_collection()"
    )


def downgrade():
    op.drop_table("incident_collections")
    op.drop_table("incident_events")
    op.drop_table("incidents")
    op.execute("DROP FUNCTION protect_incident_ledger()")
    op.execute("DROP FUNCTION check_incident_collection()")
