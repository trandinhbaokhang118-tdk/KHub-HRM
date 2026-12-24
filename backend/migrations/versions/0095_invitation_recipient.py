"""Bind employee activation to the invitation recipient."""

import sqlalchemy as sa
from alembic import op

revision = "0095"
down_revision = "0094"
branch_labels = depends_on = None


def upgrade():
    op.add_column("account_invitations", sa.Column("recipient", sa.String(120)))
    op.execute("""
        UPDATE account_invitations i
        SET recipient = lower(trim(m.recipient))
        FROM employee_emails m
        WHERE m.invitation_id = i.id AND i.consumed_at IS NULL
          AND NOT i.revoked AND i.expires_at > now()
    """)


def downgrade():
    op.drop_column("account_invitations", "recipient")
