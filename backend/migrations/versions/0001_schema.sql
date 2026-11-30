CREATE TABLE branches (
	name VARCHAR(120) NOT NULL, 
	revision INTEGER NOT NULL, 
	rest_minutes INTEGER NOT NULL, 
	daily_minutes INTEGER NOT NULL, 
	demo BOOLEAN NOT NULL, 
	id VARCHAR(36) NOT NULL, 
	PRIMARY KEY (id)
);

CREATE TABLE ai_usage (
	branch_id VARCHAR(36) NOT NULL, 
	mode VARCHAR(20) NOT NULL, 
	created_at TIMESTAMP WITH TIME ZONE NOT NULL, 
	id VARCHAR(36) NOT NULL, 
	PRIMARY KEY (id), 
	FOREIGN KEY(branch_id) REFERENCES branches (id)
);

CREATE TABLE periods (
	branch_id VARCHAR(36) NOT NULL, 
	start_at TIMESTAMP WITH TIME ZONE NOT NULL, 
	end_at TIMESTAMP WITH TIME ZONE NOT NULL, 
	deadline TIMESTAMP WITH TIME ZONE NOT NULL, 
	registration_open BOOLEAN NOT NULL, 
	id VARCHAR(36) NOT NULL, 
	PRIMARY KEY (id), 
	UNIQUE (branch_id, start_at), 
	CHECK (end_at > start_at), 
	FOREIGN KEY(branch_id) REFERENCES branches (id)
);

CREATE INDEX ix_periods_branch_id ON periods (branch_id);

CREATE TABLE skills (
	branch_id VARCHAR(36) NOT NULL, 
	name VARCHAR(80) NOT NULL, 
	id VARCHAR(36) NOT NULL, 
	PRIMARY KEY (id), 
	UNIQUE (branch_id, name), 
	FOREIGN KEY(branch_id) REFERENCES branches (id)
);

CREATE TABLE users (
	branch_id VARCHAR(36) NOT NULL, 
	login VARCHAR(120) NOT NULL, 
	password_hash TEXT NOT NULL, 
	role VARCHAR(20) NOT NULL, 
	name VARCHAR(120) NOT NULL, 
	active BOOLEAN NOT NULL, 
	id VARCHAR(36) NOT NULL, 
	PRIMARY KEY (id), 
	CHECK (role in ('manager','employee')), 
	FOREIGN KEY(branch_id) REFERENCES branches (id), 
	UNIQUE (login)
);

CREATE INDEX ix_users_branch_id ON users (branch_id);

CREATE TABLE audit (
	branch_id VARCHAR(36) NOT NULL, 
	actor_id VARCHAR(36) NOT NULL, 
	action VARCHAR(80) NOT NULL, 
	resource_id VARCHAR(36) NOT NULL, 
	created_at TIMESTAMP WITH TIME ZONE NOT NULL, 
	id VARCHAR(36) NOT NULL, 
	PRIMARY KEY (id), 
	FOREIGN KEY(branch_id) REFERENCES branches (id), 
	FOREIGN KEY(actor_id) REFERENCES users (id)
);

CREATE INDEX ix_audit_branch_id ON audit (branch_id);

CREATE TABLE auth_sessions (
	user_id VARCHAR(36) NOT NULL, 
	refresh_hash VARCHAR(64) NOT NULL, 
	expires_at TIMESTAMP WITH TIME ZONE NOT NULL, 
	revoked BOOLEAN NOT NULL, 
	id VARCHAR(36) NOT NULL, 
	PRIMARY KEY (id), 
	FOREIGN KEY(user_id) REFERENCES users (id), 
	UNIQUE (refresh_hash)
);

CREATE INDEX ix_auth_sessions_user_id ON auth_sessions (user_id);

CREATE TABLE employees (
	branch_id VARCHAR(36) NOT NULL, 
	user_id VARCHAR(36), 
	code VARCHAR(40) NOT NULL, 
	name VARCHAR(120) NOT NULL, 
	position VARCHAR(80) NOT NULL, 
	active BOOLEAN NOT NULL, 
	weekly_minutes INTEGER NOT NULL, 
	target_minutes INTEGER NOT NULL, 
	version INTEGER NOT NULL, 
	id VARCHAR(36) NOT NULL, 
	PRIMARY KEY (id), 
	UNIQUE (branch_id, code), 
	CHECK (weekly_minutes > 0 AND target_minutes > 0 AND target_minutes <= weekly_minutes), 
	FOREIGN KEY(branch_id) REFERENCES branches (id), 
	UNIQUE (user_id), 
	FOREIGN KEY(user_id) REFERENCES users (id)
);

CREATE INDEX ix_employees_branch_id ON employees (branch_id);

CREATE TABLE idempotency (
	user_id VARCHAR(36) NOT NULL, 
	key VARCHAR(100) NOT NULL, 
	path VARCHAR(160) NOT NULL, 
	body_hash VARCHAR(64) NOT NULL, 
	response JSONB NOT NULL, 
	created_at TIMESTAMP WITH TIME ZONE NOT NULL, 
	PRIMARY KEY (user_id, key), 
	FOREIGN KEY(user_id) REFERENCES users (id)
);

CREATE TABLE notifications (
	user_id VARCHAR(36) NOT NULL, 
	message VARCHAR(300) NOT NULL, 
	read BOOLEAN NOT NULL, 
	created_at TIMESTAMP WITH TIME ZONE NOT NULL, 
	id VARCHAR(36) NOT NULL, 
	PRIMARY KEY (id), 
	FOREIGN KEY(user_id) REFERENCES users (id)
);

CREATE INDEX ix_notifications_user_id ON notifications (user_id);

CREATE TABLE schedules (
	period_id VARCHAR(36) NOT NULL, 
	revision INTEGER NOT NULL, 
	version INTEGER NOT NULL, 
	input_revision INTEGER NOT NULL, 
	state VARCHAR(20) NOT NULL, 
	created_at TIMESTAMP WITH TIME ZONE NOT NULL, 
	id VARCHAR(36) NOT NULL, 
	PRIMARY KEY (id), 
	UNIQUE (period_id, revision), 
	CHECK (state in ('draft','published','superseded')), 
	FOREIGN KEY(period_id) REFERENCES periods (id)
);

CREATE INDEX ix_schedules_period_id ON schedules (period_id);

CREATE TABLE shifts (
	period_id VARCHAR(36) NOT NULL, 
	label VARCHAR(80) NOT NULL, 
	start_at TIMESTAMP WITH TIME ZONE NOT NULL, 
	end_at TIMESTAMP WITH TIME ZONE NOT NULL, 
	version INTEGER NOT NULL, 
	id VARCHAR(36) NOT NULL, 
	PRIMARY KEY (id), 
	CHECK (end_at > start_at), 
	FOREIGN KEY(period_id) REFERENCES periods (id)
);

CREATE INDEX ix_shifts_period_id ON shifts (period_id);

CREATE TABLE availability (
	employee_id VARCHAR(36) NOT NULL, 
	period_id VARCHAR(36) NOT NULL, 
	start_at TIMESTAMP WITH TIME ZONE NOT NULL, 
	end_at TIMESTAMP WITH TIME ZONE NOT NULL, 
	id VARCHAR(36) NOT NULL, 
	PRIMARY KEY (id), 
	CHECK (end_at > start_at), 
	FOREIGN KEY(employee_id) REFERENCES employees (id), 
	FOREIGN KEY(period_id) REFERENCES periods (id)
);

CREATE INDEX ix_availability_employee_id ON availability (employee_id);

CREATE INDEX ix_availability_period_id ON availability (period_id);

CREATE TABLE employee_skills (
	employee_id VARCHAR(36) NOT NULL, 
	skill_id VARCHAR(36) NOT NULL, 
	level INTEGER NOT NULL, 
	PRIMARY KEY (employee_id, skill_id), 
	CHECK (level between 1 and 5), 
	FOREIGN KEY(employee_id) REFERENCES employees (id), 
	FOREIGN KEY(skill_id) REFERENCES skills (id)
);

CREATE TABLE jobs (
	branch_id VARCHAR(36) NOT NULL, 
	schedule_id VARCHAR(36) NOT NULL, 
	owner_id VARCHAR(36) NOT NULL, 
	input_revision INTEGER NOT NULL, 
	schedule_version INTEGER NOT NULL, 
	status VARCHAR(20) NOT NULL, 
	snapshot JSONB NOT NULL, 
	result JSONB, 
	lease_until TIMESTAMP WITH TIME ZONE, 
	attempts INTEGER NOT NULL, 
	created_at TIMESTAMP WITH TIME ZONE NOT NULL, 
	id VARCHAR(36) NOT NULL, 
	PRIMARY KEY (id), 
	FOREIGN KEY(branch_id) REFERENCES branches (id), 
	FOREIGN KEY(schedule_id) REFERENCES schedules (id), 
	FOREIGN KEY(owner_id) REFERENCES users (id)
);

CREATE INDEX ix_jobs_branch_id ON jobs (branch_id);

CREATE TABLE registrations (
	employee_id VARCHAR(36) NOT NULL, 
	shift_id VARCHAR(36) NOT NULL, 
	PRIMARY KEY (employee_id, shift_id), 
	FOREIGN KEY(employee_id) REFERENCES employees (id), 
	FOREIGN KEY(shift_id) REFERENCES shifts (id)
);

CREATE TABLE requirements (
	shift_id VARCHAR(36) NOT NULL, 
	label VARCHAR(80) NOT NULL, 
	headcount INTEGER NOT NULL, 
	skills JSONB NOT NULL, 
	id VARCHAR(36) NOT NULL, 
	PRIMARY KEY (id), 
	CHECK (headcount between 1 and 50), 
	FOREIGN KEY(shift_id) REFERENCES shifts (id)
);

CREATE INDEX ix_requirements_shift_id ON requirements (shift_id);

CREATE TABLE assignments (
	schedule_id VARCHAR(36) NOT NULL, 
	employee_id VARCHAR(36) NOT NULL, 
	shift_id VARCHAR(36) NOT NULL, 
	requirement_id VARCHAR(36) NOT NULL, 
	locked BOOLEAN NOT NULL, 
	id VARCHAR(36) NOT NULL, 
	PRIMARY KEY (id), 
	UNIQUE (schedule_id, employee_id, shift_id), 
	FOREIGN KEY(schedule_id) REFERENCES schedules (id), 
	FOREIGN KEY(employee_id) REFERENCES employees (id), 
	FOREIGN KEY(shift_id) REFERENCES shifts (id), 
	FOREIGN KEY(requirement_id) REFERENCES requirements (id)
);

CREATE INDEX ix_assignments_employee_id ON assignments (employee_id);

CREATE INDEX ix_assignments_schedule_id ON assignments (schedule_id);

CREATE TABLE active_assignments (
	assignment_id VARCHAR(36) NOT NULL, 
	employee_id VARCHAR(36) NOT NULL, 
	period_id VARCHAR(36) NOT NULL, 
	branch_id VARCHAR(36) NOT NULL, 
	start_at TIMESTAMP WITH TIME ZONE NOT NULL, 
	end_at TIMESTAMP WITH TIME ZONE NOT NULL, 
	id VARCHAR(36) NOT NULL, 
	PRIMARY KEY (id), 
	CHECK (end_at > start_at), 
	UNIQUE (assignment_id), 
	FOREIGN KEY(assignment_id) REFERENCES assignments (id), 
	FOREIGN KEY(employee_id) REFERENCES employees (id), 
	FOREIGN KEY(period_id) REFERENCES periods (id), 
	FOREIGN KEY(branch_id) REFERENCES branches (id)
);

CREATE INDEX ix_active_assignments_employee_id ON active_assignments (employee_id);

CREATE INDEX ix_active_assignments_branch_id ON active_assignments (branch_id);

CREATE INDEX ix_active_assignments_period_id ON active_assignments (period_id);

CREATE TABLE swaps (
	branch_id VARCHAR(36) NOT NULL, 
	requester_id VARCHAR(36) NOT NULL, 
	recipient_id VARCHAR(36) NOT NULL, 
	source_id VARCHAR(36) NOT NULL, 
	target_id VARCHAR(36) NOT NULL, 
	status VARCHAR(30) NOT NULL, 
	reason VARCHAR(500) NOT NULL, 
	version INTEGER NOT NULL, 
	created_at TIMESTAMP WITH TIME ZONE NOT NULL, 
	id VARCHAR(36) NOT NULL, 
	PRIMARY KEY (id), 
	FOREIGN KEY(branch_id) REFERENCES branches (id), 
	FOREIGN KEY(requester_id) REFERENCES employees (id), 
	FOREIGN KEY(recipient_id) REFERENCES employees (id), 
	FOREIGN KEY(source_id) REFERENCES assignments (id), 
	FOREIGN KEY(target_id) REFERENCES assignments (id)
);

CREATE INDEX ix_swaps_branch_id ON swaps (branch_id);

CREATE EXTENSION IF NOT EXISTS btree_gist;

ALTER TABLE active_assignments ADD CONSTRAINT no_active_overlap EXCLUDE USING gist (employee_id WITH =, tstzrange(start_at,end_at,'[)') WITH &&);

CREATE UNIQUE INDEX one_published_per_period ON schedules(period_id) WHERE state = 'published';