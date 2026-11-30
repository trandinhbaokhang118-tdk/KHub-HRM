"""Server challenges, device credentials and immutable attendance evidence."""

from alembic import op

revision = "0033"
down_revision = "0032"
branch_labels = depends_on = None


def upgrade():
    op.execute(
        "CREATE TABLE attendance_policies (\n\tbranch_id VARCHAR(36) NOT NULL, \n\tversion INTEGER NOT NULL, \n\tconfig JSONB NOT NULL, \n\tactor_id VARCHAR(36) NOT NULL, \n\treason VARCHAR(500) NOT NULL, \n\tcreated_at TIMESTAMP WITH TIME ZONE NOT NULL, \n\tid VARCHAR(36) NOT NULL, \n\tPRIMARY KEY (id), \n\tUNIQUE (branch_id, version), \n\tFOREIGN KEY(branch_id) REFERENCES branches (id), \n\tFOREIGN KEY(actor_id) REFERENCES users (id)\n)"
    )
    op.execute(
        "CREATE INDEX ix_attendance_policies_branch_id ON attendance_policies (branch_id)"
    )
    op.execute(
        "CREATE TABLE attendance_credentials (\n\tid VARCHAR(1024) NOT NULL, \n\tuser_id VARCHAR(36) NOT NULL, \n\tbranch_id VARCHAR(36) NOT NULL, \n\tpublic_key BYTEA NOT NULL, \n\tsign_count BIGINT NOT NULL, \n\tlabel VARCHAR(80) NOT NULL, \n\tbacked_up BOOLEAN NOT NULL, \n\tcreated_at TIMESTAMP WITH TIME ZONE NOT NULL, \n\trevoked_at TIMESTAMP WITH TIME ZONE, \n\tPRIMARY KEY (id), \n\tFOREIGN KEY(user_id) REFERENCES users (id), \n\tFOREIGN KEY(branch_id) REFERENCES branches (id)\n)"
    )
    op.execute(
        "CREATE INDEX ix_attendance_credentials_user_id ON attendance_credentials (user_id)"
    )
    op.execute(
        "CREATE TABLE attendance_sessions (\n\tbranch_id VARCHAR(36) NOT NULL, \n\temployee_id VARCHAR(36) NOT NULL, \n\tuser_id VARCHAR(36) NOT NULL, \n\tassignment_id VARCHAR(36) NOT NULL, \n\tstart_at TIMESTAMP WITH TIME ZONE NOT NULL, \n\tend_at TIMESTAMP WITH TIME ZONE, \n\tstatus VARCHAR(24) NOT NULL, \n\tcorrection_id VARCHAR(36), \n\tversion INTEGER NOT NULL, \n\tid VARCHAR(36) NOT NULL, \n\tPRIMARY KEY (id), \n\tCHECK (status IN ('open','pending_review','abandoned') AND ((status='open' AND end_at IS NULL) OR (status<>'open' AND end_at>start_at))), \n\tFOREIGN KEY(branch_id) REFERENCES branches (id), \n\tFOREIGN KEY(employee_id) REFERENCES employees (id), \n\tFOREIGN KEY(user_id) REFERENCES users (id), \n\tFOREIGN KEY(assignment_id) REFERENCES assignments (id), \n\tUNIQUE (correction_id), \n\tFOREIGN KEY(correction_id) REFERENCES work_corrections (id)\n)"
    )
    op.execute(
        "CREATE INDEX ix_attendance_sessions_branch_id ON attendance_sessions (branch_id)"
    )
    op.execute(
        "CREATE INDEX ix_attendance_sessions_employee_id ON attendance_sessions (employee_id)"
    )
    op.execute(
        "CREATE INDEX ix_attendance_sessions_user_id ON attendance_sessions (user_id)"
    )
    op.execute(
        "CREATE UNIQUE INDEX uq_attendance_open_user ON attendance_sessions (user_id) WHERE status='open'"
    )
    op.execute(
        "CREATE TABLE attendance_challenges (\n\tuser_id VARCHAR(36) NOT NULL, \n\tbranch_id VARCHAR(36) NOT NULL, \n\tauth_session_id VARCHAR(36) NOT NULL, \n\tpurpose VARCHAR(24) NOT NULL, \n\tnonce BYTEA NOT NULL, \n\tassignment_id VARCHAR(36), \n\tattendance_session_id VARCHAR(36), \n\tpolicy_id VARCHAR(36), \n\tface_session_id VARCHAR(120), \n\texpires_at TIMESTAMP WITH TIME ZONE NOT NULL, \n\tconsumed_at TIMESTAMP WITH TIME ZONE, \n\tid VARCHAR(36) NOT NULL, \n\tPRIMARY KEY (id), \n\tFOREIGN KEY(user_id) REFERENCES users (id), \n\tFOREIGN KEY(branch_id) REFERENCES branches (id), \n\tFOREIGN KEY(auth_session_id) REFERENCES auth_sessions (id), \n\tFOREIGN KEY(assignment_id) REFERENCES assignments (id), \n\tFOREIGN KEY(policy_id) REFERENCES attendance_policies (id)\n)"
    )
    op.execute(
        "CREATE INDEX ix_attendance_challenges_user_id ON attendance_challenges (user_id)"
    )
    op.execute(
        "CREATE TABLE attendance_events (\n\tsession_id VARCHAR(36) NOT NULL, \n\tchallenge_id VARCHAR(36), \n\tcredential_id VARCHAR(1024), \n\tactor_id VARCHAR(36) NOT NULL, \n\tkind VARCHAR(24) NOT NULL, \n\tserver_time TIMESTAMP WITH TIME ZONE NOT NULL, \n\tproof JSONB NOT NULL, \n\tid VARCHAR(36) NOT NULL, \n\tPRIMARY KEY (id), \n\tFOREIGN KEY(session_id) REFERENCES attendance_sessions (id), \n\tUNIQUE (challenge_id), \n\tFOREIGN KEY(challenge_id) REFERENCES attendance_challenges (id), \n\tFOREIGN KEY(credential_id) REFERENCES attendance_credentials (id), \n\tFOREIGN KEY(actor_id) REFERENCES users (id)\n)"
    )
    op.execute(
        "CREATE INDEX ix_attendance_events_session_id ON attendance_events (session_id)"
    )
    op.execute(
        "CREATE TABLE attendance_faces (\n\tuser_id VARCHAR(36) NOT NULL, \n\tbranch_id VARCHAR(36) NOT NULL, \n\temployee_id VARCHAR(36) NOT NULL, \n\timage_encrypted TEXT, \n\tconsent VARCHAR(120) NOT NULL, \n\tstatus VARCHAR(24) NOT NULL, \n\tversion INTEGER NOT NULL, \n\treviewer_id VARCHAR(36), \n\treason VARCHAR(500) NOT NULL, \n\texpires_at TIMESTAMP WITH TIME ZONE NOT NULL, \n\tcreated_at TIMESTAMP WITH TIME ZONE NOT NULL, \n\tid VARCHAR(36) NOT NULL, \n\tPRIMARY KEY (id), \n\tCHECK (status IN ('pending','approved','revoked','expired')), \n\tFOREIGN KEY(user_id) REFERENCES users (id), \n\tFOREIGN KEY(branch_id) REFERENCES branches (id), \n\tFOREIGN KEY(employee_id) REFERENCES employees (id), \n\tFOREIGN KEY(reviewer_id) REFERENCES users (id)\n)"
    )
    op.execute(
        "CREATE INDEX ix_attendance_faces_branch_id ON attendance_faces (branch_id)"
    )
    op.execute("CREATE INDEX ix_attendance_faces_user_id ON attendance_faces (user_id)")
    op.execute(
        "CREATE UNIQUE INDEX uq_attendance_face_live ON attendance_faces (user_id, branch_id) WHERE status IN ('pending','approved')"
    )
    op.execute(
        "ALTER TABLE attendance_challenges ADD CONSTRAINT fk_attendance_challenge_session FOREIGN KEY(attendance_session_id) REFERENCES attendance_sessions (id)"
    )
    op.execute(
        """CREATE FUNCTION immutable_attendance_evidence() RETURNS trigger LANGUAGE plpgsql AS $$ BEGIN RAISE EXCEPTION 'Attendance evidence append only' USING ERRCODE='23514'; END $$"""
    )
    for table in ["attendance_policies", "attendance_events"]:
        op.execute(
            f"CREATE TRIGGER immutable_attendance_evidence BEFORE UPDATE OR DELETE ON {table} FOR EACH ROW EXECUTE FUNCTION immutable_attendance_evidence()"
        )
    op.execute("""CREATE FUNCTION guard_attendance_session() RETURNS trigger LANGUAGE plpgsql AS $$ BEGIN
      IF NOT EXISTS(SELECT 1 FROM employees WHERE id=NEW.employee_id AND branch_id=NEW.branch_id AND user_id=NEW.user_id) OR NOT EXISTS(SELECT 1 FROM assignments a JOIN schedules s ON s.id=a.schedule_id JOIN periods p ON p.id=s.period_id WHERE a.id=NEW.assignment_id AND a.employee_id=NEW.employee_id AND p.branch_id=NEW.branch_id) THEN RAISE EXCEPTION 'Attendance session scope mismatch' USING ERRCODE='23514'; END IF;
      IF NEW.correction_id IS NOT NULL AND NOT EXISTS(SELECT 1 FROM work_corrections WHERE id=NEW.correction_id AND employee_id=NEW.employee_id AND branch_id=NEW.branch_id AND start_at=NEW.start_at AND end_at=NEW.end_at) THEN RAISE EXCEPTION 'Attendance correction mismatch' USING ERRCODE='23514'; END IF;
      IF TG_OP='UPDATE' AND (OLD.status<>'open' OR NEW.start_at<>OLD.start_at OR NEW.user_id<>OLD.user_id OR NEW.employee_id<>OLD.employee_id OR NEW.branch_id<>OLD.branch_id OR NEW.assignment_id<>OLD.assignment_id OR NEW.version<>OLD.version+1) THEN RAISE EXCEPTION 'Attendance raw time immutable' USING ERRCODE='23514'; END IF; RETURN NEW; END $$""")
    op.execute(
        "CREATE TRIGGER attendance_session_guard BEFORE INSERT OR UPDATE ON attendance_sessions FOR EACH ROW EXECUTE FUNCTION guard_attendance_session()"
    )
    op.execute(
        """CREATE FUNCTION guard_attendance_credential() RETURNS trigger LANGUAGE plpgsql AS $$ BEGIN IF TG_OP='DELETE' OR NEW.id<>OLD.id OR NEW.user_id<>OLD.user_id OR NEW.branch_id<>OLD.branch_id OR NEW.public_key<>OLD.public_key OR NEW.label<>OLD.label OR NEW.created_at<>OLD.created_at OR NEW.sign_count<OLD.sign_count OR OLD.revoked_at IS NOT NULL THEN RAISE EXCEPTION 'Device key identity immutable' USING ERRCODE='23514'; END IF; RETURN NEW; END $$"""
    )
    op.execute(
        "CREATE TRIGGER attendance_credential_guard BEFORE UPDATE OR DELETE ON attendance_credentials FOR EACH ROW EXECUTE FUNCTION guard_attendance_credential()"
    )


def downgrade():
    raise RuntimeError(
        "Không tự xóa chứng cứ chấm công; cần quy trình lưu trữ đã duyệt."
    )
