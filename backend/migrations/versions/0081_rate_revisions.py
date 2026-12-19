"""Keep original wage evidence and allow one audited retirement per rate."""

import sqlalchemy as sa
from alembic import op

revision = "0081"
down_revision = "0080"
branch_labels = depends_on = None


def upgrade():
    op.add_column("wage_rates", sa.Column("retired_at", sa.DateTime(timezone=True)))
    op.add_column(
        "wage_rates", sa.Column("retired_by", sa.String(36), sa.ForeignKey("users.id"))
    )
    op.add_column("wage_rates", sa.Column("retirement_reason", sa.String(500)))
    op.drop_constraint(
        "wage_rates_employee_id_effective_day_key", "wage_rates", type_="unique"
    )
    op.create_index(
        "uq_current_wage_day",
        "wage_rates",
        ["employee_id", "effective_day"],
        unique=True,
        postgresql_where=sa.text("retired_at IS NULL"),
    )
    op.execute("""CREATE FUNCTION protect_wage_evidence() RETURNS trigger LANGUAGE plpgsql AS $$
    BEGIN
        IF TG_OP = 'DELETE' THEN RAISE EXCEPTION 'Cannot erase wage history'; END IF;
        IF OLD.retired_at IS NOT NULL OR NEW.retired_at IS NULL OR NEW.retired_by IS NULL
           OR coalesce(length(trim(NEW.retirement_reason)),0) < 10
           OR (to_jsonb(NEW) - ARRAY['retired_at','retired_by','retirement_reason'])
               IS DISTINCT FROM (to_jsonb(OLD) - ARRAY['retired_at','retired_by','retirement_reason'])
        THEN RAISE EXCEPTION 'Original wage evidence is immutable'; END IF;
        RETURN NEW;
    END $$""")
    op.execute("DROP TRIGGER immutable_wage_rates ON wage_rates")
    op.execute(
        "CREATE TRIGGER immutable_wage_rates BEFORE UPDATE OR DELETE ON wage_rates FOR EACH ROW EXECUTE FUNCTION protect_wage_evidence()"
    )


def downgrade():
    # Never discard history on downgrade.
    op.execute("""DO $$ BEGIN IF EXISTS (SELECT FROM wage_rates WHERE retired_at IS NOT NULL)
        THEN RAISE EXCEPTION 'Cannot downgrade with retired wage rates'; END IF; END $$""")
    op.execute("DROP TRIGGER immutable_wage_rates ON wage_rates")
    op.execute("DROP FUNCTION protect_wage_evidence()")
    op.execute(
        "CREATE TRIGGER immutable_wage_rates BEFORE UPDATE OR DELETE ON wage_rates FOR EACH ROW EXECUTE FUNCTION preserve_work_evidence()"
    )
    op.drop_index("uq_current_wage_day", table_name="wage_rates")
    op.create_unique_constraint(
        "wage_rates_employee_id_effective_day_key",
        "wage_rates",
        ["employee_id", "effective_day"],
    )
    for column in ["retirement_reason", "retired_by", "retired_at"]:
        op.drop_column("wage_rates", column)
