"""Explicit tenant organizations, preserving branch ownership and history."""

from uuid import uuid4
from datetime import datetime, timezone
from alembic import op
import sqlalchemy as sa

revision = "0010"
down_revision = "0009"
branch_labels = None
depends_on = None


def upgrade():
    op.create_table(
        "organizations",
        sa.Column("id", sa.String(36), primary_key=True),
        sa.Column(
            "owner_id",
            sa.String(36),
            sa.ForeignKey("users.id"),
            nullable=False,
            unique=True,
        ),
        sa.Column("name", sa.String(120), nullable=False),
        sa.Column("active", sa.Boolean, nullable=False),
        sa.Column("version", sa.Integer, nullable=False),
        sa.Column("created_at", sa.DateTime(timezone=True), nullable=False),
    )
    op.add_column("branches", sa.Column("organization_id", sa.String(36)))
    op.create_foreign_key(
        "fk_branch_organization",
        "branches",
        "organizations",
        ["organization_id"],
        ["id"],
    )
    op.create_index("ix_branches_organization_id", "branches", ["organization_id"])
    conn = op.get_bind()
    for uid, name in conn.execute(
        sa.text(
            "SELECT DISTINCT u.id,u.name FROM users u JOIN branch_ownerships b ON b.user_id=u.id ORDER BY u.id"
        )
    ):
        oid = str(uuid4())
        conn.execute(
            sa.text(
                "INSERT INTO organizations(id,owner_id,name,active,version,created_at) VALUES(:id,:uid,:name,true,1,:now)"
            ),
            dict(id=oid, uid=uid, name=name, now=datetime.now(timezone.utc)),
        )
        conn.execute(
            sa.text(
                "UPDATE branches SET organization_id=:oid WHERE id IN (SELECT branch_id FROM branch_ownerships WHERE user_id=:uid)"
            ),
            dict(oid=oid, uid=uid),
        )
    op.create_table(
        "owner_activations",
        sa.Column("id", sa.String(36), primary_key=True),
        sa.Column("user_id", sa.String(36), sa.ForeignKey("users.id"), nullable=False),
        sa.Column(
            "branch_id", sa.String(36), sa.ForeignKey("branches.id"), nullable=False
        ),
        sa.Column(
            "issued_by", sa.String(36), sa.ForeignKey("users.id"), nullable=False
        ),
        sa.Column("token_hash", sa.String(64), nullable=False, unique=True),
        sa.Column("expires_at", sa.DateTime(timezone=True), nullable=False),
        sa.Column("consumed_at", sa.DateTime(timezone=True)),
    )
    op.create_index("ix_owner_activations_user_id", "owner_activations", ["user_id"])


def downgrade():
    op.drop_table("owner_activations")
    op.drop_constraint("fk_branch_organization", "branches", type_="foreignkey")
    op.drop_index("ix_branches_organization_id", table_name="branches")
    op.drop_column("branches", "organization_id")
    op.drop_table("organizations")
