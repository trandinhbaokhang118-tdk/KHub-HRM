"""Allow a position review request without changing employee permissions."""

from alembic import op

revision = "0099"
down_revision = "0098"
branch_labels = depends_on = None

BASE = "'advance','salary_review','feedback','late_arrival','early_departure','leave_workplace','shift_cover','shift_rotation'"


def replace_kinds(kinds):
    table = "staff_service_requests"
    name = "ck_staff_service_requests_kind"
    op.drop_constraint(name, table, type_="check")
    op.create_check_constraint(name, table, f"kind in ({kinds})")


def upgrade():
    replace_kinds(BASE + ",'position_review'")


def downgrade():
    # PostgreSQL refuses downgrade if any position requests would be invalid.
    replace_kinds(BASE)
