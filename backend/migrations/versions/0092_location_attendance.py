"""Bind location-only events to the current branch policy and login."""

from alembic import op

revision = "0092"
down_revision = "0091"
branch_labels = depends_on = None


def install_guard(location):
    op.execute(f"""
    CREATE OR REPLACE FUNCTION guard_attendance_event() RETURNS trigger LANGUAGE plpgsql AS $$
    BEGIN
      IF NOT EXISTS (SELECT 1 FROM attendance_sessions WHERE id=NEW.session_id) THEN
        RAISE EXCEPTION 'Attendance session missing' USING ERRCODE='23514';
      END IF;
      IF NEW.kind IN ('in','out') AND NOT EXISTS (
        SELECT 1 FROM attendance_sessions s
        JOIN attendance_challenges c ON c.id=NEW.challenge_id
        JOIN auth_sessions a ON a.id=c.auth_session_id
        WHERE s.id=NEW.session_id AND c.branch_id=s.branch_id AND c.user_id=s.user_id
          AND c.assignment_id=s.assignment_id AND c.purpose=NEW.kind AND c.consumed_at IS NOT NULL
          AND a.user_id=s.user_id AND NEW.actor_id=s.user_id
          AND (NEW.kind='in' OR c.attendance_session_id=s.id)
          AND (EXISTS (
            SELECT 1 FROM attendance_credentials d WHERE d.id=NEW.credential_id
              AND d.user_id=s.user_id AND d.branch_id=s.branch_id AND d.revoked_at IS NULL
          ) OR ({location}))
      ) THEN
        RAISE EXCEPTION 'Attendance evidence scope mismatch' USING ERRCODE='23514';
      END IF;
      RETURN NEW;
    END $$""")


def upgrade():
    install_guard("""
        NEW.credential_id IS NULL AND NEW.proof->>'presence'='location_only'
        AND NEW.proof->>'user_verified'='false' AND c.consumed_at=NEW.server_time
        AND c.expires_at>NEW.server_time
        AND EXISTS (
            SELECT 1 FROM attendance_policies p
            WHERE p.id=c.policy_id AND p.branch_id=s.branch_id
              AND p.id=NEW.proof->>'policy_id' AND p.version::text=NEW.proof->>'policy_version'
              AND p.config->>'active'='true' AND p.config->>'location_only'='true'
              AND p.config->>'require_face'='false'
              AND NOT EXISTS (SELECT 1 FROM attendance_policies newer
                              WHERE newer.branch_id=s.branch_id AND newer.version>p.version)
        )
    """)


def downgrade():
    install_guard("FALSE")
