"""Structured employee request details and request categories."""

from alembic import op
import sqlalchemy as sa
from sqlalchemy.dialects.postgresql import JSONB

revision = "0045"
down_revision = "0044"
branch_labels = depends_on = None


def upgrade():
    op.add_column(
        "staff_service_requests",
        sa.Column(
            "details",
            JSONB,
            nullable=False,
            server_default=sa.text("'{}'::jsonb"),
        ),
    )
    bind = op.get_bind()
    for constraint in sa.inspect(bind).get_check_constraints("staff_service_requests"):
        sqltext = (constraint.get("sqltext") or "").lower()
        if "kind" in sqltext and "advance" in sqltext:
            op.drop_constraint(
                constraint["name"], "staff_service_requests", type_="check"
            )
    op.create_check_constraint(
        "ck_staff_service_requests_kind",
        "staff_service_requests",
        "kind in ('advance','salary_review','feedback','late_arrival','early_departure','leave_workplace','shift_cover','shift_rotation')",
    )


def downgrade():
    raise RuntimeError("Preserve employee request history; use a forward migration.")
