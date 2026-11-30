"""Object scope and append-only guards for device evidence."""

from alembic import op

revision = "0034"
down_revision = "0033"
branch_labels = depends_on = None


def upgrade():
    op.create_index(
        "ix_attendance_challenge_expiry", "attendance_challenges", ["expires_at"]
    )
    op.create_check_constraint(
        "ck_attendance_face_independent",
        "attendance_faces",
        "reviewer_id IS NULL OR reviewer_id<>user_id",
    )
    op.create_check_constraint(
        "ck_attendance_face_payload",
        "attendance_faces",
        "(status IN ('pending','approved') AND image_encrypted IS NOT NULL) OR (status IN ('revoked','expired') AND image_encrypted IS NULL)",
    )
    op.create_check_constraint(
        "ck_attendance_event_kind",
        "attendance_events",
        "kind IN ('in','out','abandon')",
    )
    op.execute(
        "CREATE TRIGGER attendance_session_no_delete BEFORE DELETE ON attendance_sessions FOR EACH ROW EXECUTE FUNCTION immutable_attendance_evidence()"
    )
    op.execute("""CREATE FUNCTION guard_attendance_event() RETURNS trigger LANGUAGE plpgsql AS $$ BEGIN
 IF NOT EXISTS(SELECT 1 FROM attendance_sessions WHERE id=NEW.session_id) THEN RAISE EXCEPTION 'Attendance session missing' USING ERRCODE='23514'; END IF;
 IF NEW.kind IN ('in','out') AND NOT EXISTS(SELECT 1 FROM attendance_sessions s JOIN attendance_challenges c ON c.id=NEW.challenge_id JOIN attendance_credentials d ON d.id=NEW.credential_id JOIN auth_sessions a ON a.id=c.auth_session_id WHERE s.id=NEW.session_id AND c.branch_id=s.branch_id AND c.user_id=s.user_id AND c.assignment_id=s.assignment_id AND c.purpose=NEW.kind AND c.consumed_at IS NOT NULL AND d.user_id=s.user_id AND d.branch_id=s.branch_id AND d.revoked_at IS NULL AND a.user_id=s.user_id AND NEW.actor_id=s.user_id AND (NEW.kind='in' OR c.attendance_session_id=s.id)) THEN RAISE EXCEPTION 'Attendance evidence scope mismatch' USING ERRCODE='23514'; END IF;
 RETURN NEW; END $$""")
    op.execute(
        "CREATE TRIGGER attendance_event_scope BEFORE INSERT ON attendance_events FOR EACH ROW EXECUTE FUNCTION guard_attendance_event()"
    )
    op.execute("""CREATE FUNCTION guard_attendance_face() RETURNS trigger LANGUAGE plpgsql AS $$ BEGIN
 IF NOT EXISTS(SELECT 1 FROM employees WHERE id=NEW.employee_id AND user_id=NEW.user_id AND branch_id=NEW.branch_id) THEN RAISE EXCEPTION 'Face enrollment scope mismatch' USING ERRCODE='23514'; END IF;
 IF TG_OP='UPDATE' AND (NEW.user_id<>OLD.user_id OR NEW.branch_id<>OLD.branch_id OR NEW.employee_id<>OLD.employee_id OR NEW.consent<>OLD.consent OR NEW.expires_at<>OLD.expires_at OR NEW.version<>OLD.version+1 OR (OLD.image_encrypted IS NULL AND NEW.image_encrypted IS NOT NULL) OR (NEW.image_encrypted IS NOT NULL AND NEW.image_encrypted<>OLD.image_encrypted)) THEN RAISE EXCEPTION 'Face enrollment identity/payload immutable' USING ERRCODE='23514'; END IF;
 RETURN NEW; END $$""")
    op.execute(
        "CREATE TRIGGER attendance_face_scope BEFORE INSERT OR UPDATE ON attendance_faces FOR EACH ROW EXECUTE FUNCTION guard_attendance_face()"
    )


def downgrade():
    raise RuntimeError("Không tự hạ kiểm soát chứng cứ chấm công.")
