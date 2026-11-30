-- Run manually in pgAdmin Query Tool on a NEW EMPTY PostgreSQL17 database.
-- Schema only: no old business rows, passwords or accounts are restored.
BEGIN;
--
-- PostgreSQL database dump
--


-- Dumped from database version 17.11
-- Dumped by pg_dump version 17.11

SET statement_timeout = 0;
SET lock_timeout = 0;
SET idle_in_transaction_session_timeout = 0;
SET transaction_timeout = 0;
SET client_encoding = 'UTF8';
SET standard_conforming_strings = on;
SELECT pg_catalog.set_config('search_path', '', false);
SET check_function_bodies = false;
SET xmloption = content;
SET client_min_messages = warning;
SET row_security = off;

--
-- Name: khub_review; Type: SCHEMA; Schema: -; Owner: -
--

CREATE SCHEMA khub_review;


--
-- Name: btree_gist; Type: EXTENSION; Schema: -; Owner: -
--

CREATE EXTENSION IF NOT EXISTS btree_gist WITH SCHEMA public;


--
-- Name: EXTENSION btree_gist; Type: COMMENT; Schema: -; Owner: -
--

COMMENT ON EXTENSION btree_gist IS 'support for indexing common datatypes in GiST';


--
-- Name: check_incident_collection(); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.check_incident_collection() RETURNS trigger
    LANGUAGE plpgsql
    AS $$
      DECLARE ceiling bigint; current_status text; already bigint; reserved bigint;
      BEGIN
      SELECT agreed_vnd,status INTO ceiling,current_status FROM incidents WHERE id=NEW.incident_id FOR UPDATE;
      IF current_status <> 'resolved' THEN RAISE EXCEPTION 'incident not acknowledged'; END IF;
      SELECT coalesce(sum(amount_vnd),0) INTO already FROM incident_collections WHERE incident_id=NEW.incident_id;
      SELECT coalesce(sum(amount_vnd),0) INTO reserved FROM payroll_vouchers WHERE incident_id=NEW.incident_id AND status='approved';
      IF already+reserved+NEW.amount_vnd>ceiling THEN RAISE EXCEPTION 'incident collection exceeds unallocated balance' USING ERRCODE='23514'; END IF;
      RETURN NEW; END $$;


--
-- Name: guard_access_grant_scope(); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.guard_access_grant_scope() RETURNS trigger
    LANGUAGE plpgsql
    AS $$ BEGIN
      IF NOT EXISTS(SELECT 1 FROM branch_access_roles WHERE id=NEW.role_id AND branch_id=NEW.branch_id) THEN RAISE EXCEPTION 'Invalid role branch scope' USING ERRCODE='23514'; END IF;
      IF NEW.department_id IS NOT NULL AND NOT EXISTS(SELECT 1 FROM departments d JOIN branches b ON b.organization_id=d.organization_id WHERE d.id=NEW.department_id AND b.id=NEW.branch_id) THEN RAISE EXCEPTION 'Invalid department organization' USING ERRCODE='23514'; END IF;
      RETURN NEW;
    END $$;


--
-- Name: guard_approval_case(); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.guard_approval_case() RETURNS trigger
    LANGUAGE plpgsql
    AS $$ BEGIN
      IF TG_OP='DELETE' THEN RAISE EXCEPTION 'Approval case must retain history' USING ERRCODE='23514'; END IF;
      IF TG_OP='UPDATE' AND (NEW.id<>OLD.id OR NEW.branch_id<>OLD.branch_id OR NEW.definition_id<>OLD.definition_id OR NEW.kind<>OLD.kind OR NEW.object_id<>OLD.object_id OR NEW.employee_id<>OLD.employee_id OR NEW.cycle<>OLD.cycle OR NEW.blocked_users<>OLD.blocked_users OR NEW.version<>OLD.version+1 OR NEW.current_step<OLD.current_step OR OLD.status<>'pending') THEN RAISE EXCEPTION 'Approval identity/version/progress immutable' USING ERRCODE='23514'; END IF;
      IF NOT EXISTS(SELECT 1 FROM approval_definitions WHERE id=NEW.definition_id AND branch_id=NEW.branch_id AND kind=NEW.kind) OR NOT EXISTS(SELECT 1 FROM employees WHERE id=NEW.employee_id AND branch_id=NEW.branch_id) THEN RAISE EXCEPTION 'Approval case branch scope invalid' USING ERRCODE='23514'; END IF;
      IF NOT ((NEW.kind='leave' AND EXISTS(SELECT 1 FROM leave_requests WHERE id=NEW.object_id AND branch_id=NEW.branch_id AND employee_id=NEW.employee_id)) OR (NEW.kind='attendance' AND EXISTS(SELECT 1 FROM work_corrections WHERE id=NEW.object_id AND branch_id=NEW.branch_id AND employee_id=NEW.employee_id)) OR (NEW.kind='profile' AND EXISTS(SELECT 1 FROM profile_requests WHERE id=NEW.object_id AND branch_id=NEW.branch_id AND employee_id=NEW.employee_id)) OR (NEW.kind='task' AND EXISTS(SELECT 1 FROM staff_tasks WHERE id=NEW.object_id AND branch_id=NEW.branch_id AND employee_id=NEW.employee_id)) OR (NEW.kind='swap' AND EXISTS(SELECT 1 FROM swaps WHERE id=NEW.object_id AND branch_id=NEW.branch_id AND requester_id=NEW.employee_id))) THEN RAISE EXCEPTION 'Approval case object scope invalid' USING ERRCODE='23514'; END IF;
      RETURN NEW; END $$;


--
-- Name: guard_attendance_credential(); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.guard_attendance_credential() RETURNS trigger
    LANGUAGE plpgsql
    AS $$ BEGIN IF TG_OP='DELETE' OR NEW.id<>OLD.id OR NEW.user_id<>OLD.user_id OR NEW.branch_id<>OLD.branch_id OR NEW.public_key<>OLD.public_key OR NEW.label<>OLD.label OR NEW.created_at<>OLD.created_at OR NEW.sign_count<OLD.sign_count OR OLD.revoked_at IS NOT NULL THEN RAISE EXCEPTION 'Device key identity immutable' USING ERRCODE='23514'; END IF; RETURN NEW; END $$;


--
-- Name: guard_attendance_event(); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.guard_attendance_event() RETURNS trigger
    LANGUAGE plpgsql
    AS $$ BEGIN
 IF NOT EXISTS(SELECT 1 FROM attendance_sessions WHERE id=NEW.session_id) THEN RAISE EXCEPTION 'Attendance session missing' USING ERRCODE='23514'; END IF;
 IF NEW.kind IN ('in','out') AND NOT EXISTS(SELECT 1 FROM attendance_sessions s JOIN attendance_challenges c ON c.id=NEW.challenge_id JOIN attendance_credentials d ON d.id=NEW.credential_id JOIN auth_sessions a ON a.id=c.auth_session_id WHERE s.id=NEW.session_id AND c.branch_id=s.branch_id AND c.user_id=s.user_id AND c.assignment_id=s.assignment_id AND c.purpose=NEW.kind AND c.consumed_at IS NOT NULL AND d.user_id=s.user_id AND d.branch_id=s.branch_id AND d.revoked_at IS NULL AND a.user_id=s.user_id AND NEW.actor_id=s.user_id AND (NEW.kind='in' OR c.attendance_session_id=s.id)) THEN RAISE EXCEPTION 'Attendance evidence scope mismatch' USING ERRCODE='23514'; END IF;
 RETURN NEW; END $$;


--
-- Name: guard_attendance_face(); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.guard_attendance_face() RETURNS trigger
    LANGUAGE plpgsql
    AS $$ BEGIN
 IF NOT EXISTS(SELECT 1 FROM employees WHERE id=NEW.employee_id AND user_id=NEW.user_id AND branch_id=NEW.branch_id) THEN RAISE EXCEPTION 'Face enrollment scope mismatch' USING ERRCODE='23514'; END IF;
 IF TG_OP='UPDATE' AND (NEW.user_id<>OLD.user_id OR NEW.branch_id<>OLD.branch_id OR NEW.employee_id<>OLD.employee_id OR NEW.consent<>OLD.consent OR NEW.expires_at<>OLD.expires_at OR NEW.version<>OLD.version+1 OR (OLD.image_encrypted IS NULL AND NEW.image_encrypted IS NOT NULL) OR (NEW.image_encrypted IS NOT NULL AND NEW.image_encrypted<>OLD.image_encrypted)) THEN RAISE EXCEPTION 'Face enrollment identity/payload immutable' USING ERRCODE='23514'; END IF;
 RETURN NEW; END $$;


--
-- Name: guard_attendance_session(); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.guard_attendance_session() RETURNS trigger
    LANGUAGE plpgsql
    AS $$ BEGIN
      IF NOT EXISTS(SELECT 1 FROM employees WHERE id=NEW.employee_id AND branch_id=NEW.branch_id AND user_id=NEW.user_id) OR NOT EXISTS(SELECT 1 FROM assignments a JOIN schedules s ON s.id=a.schedule_id JOIN periods p ON p.id=s.period_id WHERE a.id=NEW.assignment_id AND a.employee_id=NEW.employee_id AND p.branch_id=NEW.branch_id) THEN RAISE EXCEPTION 'Attendance session scope mismatch' USING ERRCODE='23514'; END IF;
      IF NEW.correction_id IS NOT NULL AND NOT EXISTS(SELECT 1 FROM work_corrections WHERE id=NEW.correction_id AND employee_id=NEW.employee_id AND branch_id=NEW.branch_id AND start_at=NEW.start_at AND end_at=NEW.end_at) THEN RAISE EXCEPTION 'Attendance correction mismatch' USING ERRCODE='23514'; END IF;
      IF TG_OP='UPDATE' AND (OLD.status<>'open' OR NEW.start_at<>OLD.start_at OR NEW.user_id<>OLD.user_id OR NEW.employee_id<>OLD.employee_id OR NEW.branch_id<>OLD.branch_id OR NEW.assignment_id<>OLD.assignment_id OR NEW.version<>OLD.version+1) THEN RAISE EXCEPTION 'Attendance raw time immutable' USING ERRCODE='23514'; END IF; RETURN NEW; END $$;


--
-- Name: guard_kpi_source(); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.guard_kpi_source() RETURNS trigger
    LANGUAGE plpgsql
    AS $$ BEGIN
      IF TG_OP='DELETE' THEN RAISE EXCEPTION 'KPI source cannot be deleted' USING ERRCODE='23514'; END IF;
      IF to_jsonb(NEW)-ARRAY['status','version'] IS DISTINCT FROM to_jsonb(OLD)-ARRAY['status','version'] OR NEW.version <> OLD.version+1 OR OLD.status='void' OR NOT (NEW.status='void' OR (OLD.status='draft' AND NEW.status='approved')) THEN RAISE EXCEPTION 'Invalid KPI source mutation' USING ERRCODE='23514'; END IF;
      IF NEW.status='void' AND EXISTS(SELECT 1 FROM payroll_vouchers WHERE assessment_id=OLD.id AND status NOT IN ('void','rejected')) THEN RAISE EXCEPTION 'KPI has an active bonus source' USING ERRCODE='23514'; END IF;
      RETURN NEW; END $$;


--
-- Name: guard_payroll_payment(); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.guard_payroll_payment() RETURNS trigger
    LANGUAGE plpgsql
    AS $$
        DECLARE due bigint; state text; paid bigint;
        BEGIN
            SELECT total_vnd,status INTO due,state FROM payrolls WHERE id=NEW.payroll_id FOR UPDATE;
            SELECT coalesce(sum(amount_vnd),0) INTO paid FROM payroll_payments WHERE payroll_id=NEW.payroll_id;
            IF state IS DISTINCT FROM 'approved' OR NEW.amount_vnd+paid>due THEN
                RAISE EXCEPTION 'Payment requires approved payroll and cannot exceed outstanding amount' USING ERRCODE='23514';
            END IF;
            RETURN NEW;
        END $$;


--
-- Name: guard_payroll_voucher(); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.guard_payroll_voucher() RETURNS trigger
    LANGUAGE plpgsql
    AS $$
      DECLARE ceiling bigint; incident_employee text; incident_branch text; incident_state text; collected bigint; reserved bigint;
      BEGIN
      IF TG_OP='DELETE' THEN RAISE EXCEPTION 'Payroll sources cannot be deleted' USING ERRCODE='23514'; END IF;
      IF EXISTS(SELECT 1 FROM payrolls WHERE employee_id=NEW.employee_id AND month=NEW.month AND status='approved') THEN RAISE EXCEPTION 'Payroll month is closed' USING ERRCODE='23514'; END IF;
      IF TG_OP='INSERT' THEN
        IF NEW.status <> (CASE WHEN NEW.kind='debit' THEN 'pending_employee' ELSE 'draft' END) OR NEW.version<>1 THEN RAISE EXCEPTION 'Payroll source must start pending' USING ERRCODE='23514'; END IF;
        RETURN NEW;
      END IF;
      IF to_jsonb(NEW)-ARRAY['status','version'] IS DISTINCT FROM to_jsonb(OLD)-ARRAY['status','version'] OR NEW.version<>OLD.version+1 OR OLD.status IN ('void','rejected') THEN RAISE EXCEPTION 'Invalid source mutation' USING ERRCODE='23514'; END IF;
      IF NOT (NEW.status='void' OR (NEW.kind='debit' AND OLD.status='pending_employee' AND NEW.status IN ('acknowledged','rejected')) OR (NEW.kind='debit' AND OLD.status='acknowledged' AND NEW.status='approved') OR (NEW.kind<>'debit' AND OLD.status='draft' AND NEW.status='approved')) THEN RAISE EXCEPTION 'Invalid source state' USING ERRCODE='23514'; END IF;
      IF NEW.kind='debit' AND NEW.status='approved' THEN
        SELECT agreed_vnd,employee_id,branch_id,status INTO ceiling,incident_employee,incident_branch,incident_state FROM incidents WHERE id=NEW.incident_id FOR UPDATE;
        SELECT coalesce(sum(amount_vnd),0) INTO collected FROM incident_collections WHERE incident_id=NEW.incident_id;
        SELECT coalesce(sum(amount_vnd),0) INTO reserved FROM payroll_vouchers WHERE incident_id=NEW.incident_id AND status='approved' AND id<>NEW.id;
        IF incident_state IS DISTINCT FROM 'resolved' OR incident_employee<>NEW.employee_id OR incident_branch<>NEW.branch_id OR collected+reserved+NEW.amount_vnd>ceiling THEN RAISE EXCEPTION 'Material recovery exceeds acknowledged obligation' USING ERRCODE='23514'; END IF;
      END IF;
      RETURN NEW; END $$;


--
-- Name: guard_pending_payroll_sources(); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.guard_pending_payroll_sources() RETURNS trigger
    LANGUAGE plpgsql
    AS $$ BEGIN
      IF NEW.status='approved' AND OLD.status<>'approved' AND EXISTS(SELECT 1 FROM payroll_vouchers WHERE employee_id=NEW.employee_id AND month=NEW.month AND status IN ('draft','pending_employee','acknowledged')) THEN RAISE EXCEPTION 'Payroll has unresolved source vouchers' USING ERRCODE='23514'; END IF;
      RETURN NEW; END $$;


--
-- Name: guard_private_file(); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.guard_private_file() RETURNS trigger
    LANGUAGE plpgsql
    AS $$ BEGIN
      IF TG_OP='DELETE' THEN RAISE EXCEPTION 'Erase payload, retain audit metadata' USING ERRCODE='23514'; END IF;
      IF TG_OP='UPDATE' THEN
        IF NEW.id<>OLD.id OR NEW.branch_id<>OLD.branch_id OR NEW.employee_id<>OLD.employee_id OR NEW.task_id IS DISTINCT FROM OLD.task_id OR NEW.contract_revision_id IS DISTINCT FROM OLD.contract_revision_id OR NEW.sha256<>OLD.sha256 OR NEW.name<>OLD.name OR NEW.mime<>OLD.mime OR NEW.size<>OLD.size OR NEW.created_by<>OLD.created_by OR NEW.created_at<>OLD.created_at OR NEW.expires_at<>OLD.expires_at OR OLD.deleted_at IS NOT NULL OR NEW.data IS NOT NULL OR NEW.deleted_at IS NULL OR NEW.version<>OLD.version+1 THEN RAISE EXCEPTION 'Private file content and identity immutable' USING ERRCODE='23514'; END IF;
      ELSE
        IF NOT EXISTS(SELECT 1 FROM employees WHERE id=NEW.employee_id AND branch_id=NEW.branch_id) OR (NEW.task_id IS NOT NULL AND NOT EXISTS(SELECT 1 FROM staff_tasks WHERE id=NEW.task_id AND branch_id=NEW.branch_id AND employee_id=NEW.employee_id)) OR (NEW.contract_revision_id IS NOT NULL AND NOT EXISTS(SELECT 1 FROM contract_revisions r JOIN employment_contracts c ON c.id=r.contract_id WHERE r.id=NEW.contract_revision_id AND c.branch_id=NEW.branch_id AND c.employee_id=NEW.employee_id)) THEN RAISE EXCEPTION 'Private file object scope invalid' USING ERRCODE='23514'; END IF;
      END IF; RETURN NEW; END $$;


--
-- Name: guard_signed_contract_pdf(); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.guard_signed_contract_pdf() RETURNS trigger
    LANGUAGE plpgsql
    AS $$ BEGIN
      IF TG_OP<>'INSERT' THEN RAISE EXCEPTION 'Signed PDF immutable' USING ERRCODE='23514'; END IF;
      IF NOT EXISTS(SELECT 1 FROM contract_revisions r JOIN employment_contracts c ON c.id=r.contract_id JOIN contract_events e ON e.contract_id=c.id AND e.revision=r.revision AND e.action='publish' WHERE r.id=NEW.revision_id AND c.branch_id=NEW.branch_id) THEN RAISE EXCEPTION 'Published revision and branch required' USING ERRCODE='23514'; END IF;
      RETURN NEW; END $$;


--
-- Name: immutable_access_event(); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.immutable_access_event() RETURNS trigger
    LANGUAGE plpgsql
    AS $$ BEGIN RAISE EXCEPTION 'Access events are immutable' USING ERRCODE='23514'; END $$;


--
-- Name: immutable_access_identity(); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.immutable_access_identity() RETURNS trigger
    LANGUAGE plpgsql
    AS $$ BEGIN
      IF TG_OP='DELETE' OR NEW.id<>OLD.id OR NEW.branch_id<>OLD.branch_id THEN RAISE EXCEPTION 'Archive access records; do not change identity or scope' USING ERRCODE='23514'; END IF;
      IF TG_TABLE_NAME='branch_access_grants' THEN
        IF NEW.role_id<>OLD.role_id OR NEW.user_id<>OLD.user_id OR NEW.department_id IS DISTINCT FROM OLD.department_id THEN RAISE EXCEPTION 'Create a new grant for a different scope' USING ERRCODE='23514'; END IF;
      END IF;
      RETURN NEW;
    END $$;


--
-- Name: immutable_approval_record(); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.immutable_approval_record() RETURNS trigger
    LANGUAGE plpgsql
    AS $$ BEGIN RAISE EXCEPTION 'Approval definition/event append only' USING ERRCODE='23514'; END $$;


--
-- Name: immutable_attendance_evidence(); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.immutable_attendance_evidence() RETURNS trigger
    LANGUAGE plpgsql
    AS $$ BEGIN RAISE EXCEPTION 'Attendance evidence append only' USING ERRCODE='23514'; END $$;


--
-- Name: preserve_closed_payroll(); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.preserve_closed_payroll() RETURNS trigger
    LANGUAGE plpgsql
    AS $$
        BEGIN IF OLD.status='approved' THEN RAISE EXCEPTION 'Closed payroll is immutable'; END IF;
        IF TG_OP='DELETE' THEN RETURN OLD; END IF; RETURN NEW; END $$;


--
-- Name: preserve_payroll_source_event(); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.preserve_payroll_source_event() RETURNS trigger
    LANGUAGE plpgsql
    AS $$ BEGIN RAISE EXCEPTION 'Payroll source events are immutable' USING ERRCODE='23514'; END $$;


--
-- Name: preserve_work_evidence(); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.preserve_work_evidence() RETURNS trigger
    LANGUAGE plpgsql
    AS $$
        BEGIN RAISE EXCEPTION 'Approved work and decisions are immutable'; END $$;


--
-- Name: protect_incident_ledger(); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.protect_incident_ledger() RETURNS trigger
    LANGUAGE plpgsql
    AS $$ BEGIN RAISE EXCEPTION 'incident ledger is immutable'; END $$;


--
-- Name: reject_contract_revision_change(); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.reject_contract_revision_change() RETURNS trigger
    LANGUAGE plpgsql
    AS $$ BEGIN RAISE EXCEPTION 'Contract revisions are immutable' USING ERRCODE = '23514'; END $$;


--
-- Name: reject_internal_content_change(); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.reject_internal_content_change() RETURNS trigger
    LANGUAGE plpgsql
    AS $$ BEGIN RAISE EXCEPTION 'Internal content versions and receipts are immutable' USING ERRCODE = '23514'; END $$;


--
-- Name: reject_payroll_policy_change(); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.reject_payroll_policy_change() RETURNS trigger
    LANGUAGE plpgsql
    AS $$ BEGIN RAISE EXCEPTION 'Payroll policy versions and executions are immutable' USING ERRCODE = '23514'; END $$;


--
-- Name: validate_employee_catalog(); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.validate_employee_catalog() RETURNS trigger
    LANGUAGE plpgsql
    AS $$
    BEGIN
      IF NEW.position_id IS NOT NULL AND NOT EXISTS (SELECT 1 FROM catalog_entries WHERE id=NEW.position_id AND branch_id=NEW.branch_id AND kind='position') THEN RAISE EXCEPTION 'Invalid employee position scope' USING ERRCODE='23514'; END IF;
      IF NEW.level_id IS NOT NULL AND NOT EXISTS (SELECT 1 FROM catalog_entries WHERE id=NEW.level_id AND branch_id=NEW.branch_id AND kind='level') THEN RAISE EXCEPTION 'Invalid employee level scope' USING ERRCODE='23514'; END IF;
      IF NEW.area_id IS NOT NULL AND NOT EXISTS (SELECT 1 FROM catalog_entries WHERE id=NEW.area_id AND branch_id=NEW.branch_id AND kind='area') THEN RAISE EXCEPTION 'Invalid employee area scope' USING ERRCODE='23514'; END IF;
      RETURN NEW;
    END $$;


SET default_tablespace = '';

SET default_table_access_method = heap;

--
-- Name: users; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.users (
    branch_id character varying(36) NOT NULL,
    login character varying(120) NOT NULL,
    password_hash text NOT NULL,
    role character varying(20) NOT NULL,
    name character varying(120) NOT NULL,
    active boolean NOT NULL,
    id character varying(36) NOT NULL,
    mfa_secret text,
    mfa_pending text,
    mfa_pending_until timestamp with time zone,
    mfa_counter integer DEFAULT '-1'::integer NOT NULL,
    mfa_recovery_hashes jsonb DEFAULT '[]'::jsonb NOT NULL,
    CONSTRAINT users_role_check CHECK (((role)::text = ANY ((ARRAY['owner'::character varying, 'admin'::character varying, 'employee'::character varying])::text[])))
);


--
-- Name: account_roles; Type: VIEW; Schema: khub_review; Owner: -
--

CREATE VIEW khub_review.account_roles WITH (security_barrier='true') AS
 SELECT id,
    branch_id,
    role,
    active
   FROM public.users;


--
-- Name: account_invitations; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.account_invitations (
    id character varying(36) NOT NULL,
    branch_id character varying(36) NOT NULL,
    employee_id character varying(36) NOT NULL,
    issued_by character varying(36) NOT NULL,
    token_hash character varying(64) NOT NULL,
    expires_at timestamp with time zone NOT NULL,
    consumed_at timestamp with time zone,
    revoked boolean DEFAULT false NOT NULL
);


--
-- Name: active_assignments; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.active_assignments (
    assignment_id character varying(36) NOT NULL,
    employee_id character varying(36) NOT NULL,
    period_id character varying(36) NOT NULL,
    branch_id character varying(36) NOT NULL,
    start_at timestamp with time zone NOT NULL,
    end_at timestamp with time zone NOT NULL,
    id character varying(36) NOT NULL,
    CONSTRAINT active_assignments_check CHECK ((end_at > start_at))
);


--
-- Name: ai_usage; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.ai_usage (
    branch_id character varying(36) NOT NULL,
    mode character varying(20) NOT NULL,
    created_at timestamp with time zone NOT NULL,
    id character varying(36) NOT NULL
);


--
-- Name: alembic_version; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.alembic_version (
    version_num character varying(32) NOT NULL
);


--
-- Name: approval_case_events; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.approval_case_events (
    id character varying(36) NOT NULL,
    case_id character varying(36) NOT NULL,
    version integer NOT NULL,
    actor_id character varying(36) NOT NULL,
    action character varying(24) NOT NULL,
    reason character varying(500) NOT NULL,
    snapshot jsonb NOT NULL,
    created_at timestamp with time zone NOT NULL
);


--
-- Name: approval_cases; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.approval_cases (
    id character varying(36) NOT NULL,
    branch_id character varying(36) NOT NULL,
    definition_id character varying(36) NOT NULL,
    kind character varying(20) NOT NULL,
    object_id character varying(36) NOT NULL,
    employee_id character varying(36) NOT NULL,
    cycle integer NOT NULL,
    object_version integer NOT NULL,
    version integer NOT NULL,
    steps jsonb NOT NULL,
    blocked_users jsonb NOT NULL,
    current_step integer NOT NULL,
    current_reviewers jsonb NOT NULL,
    status character varying(20) NOT NULL,
    created_at timestamp with time zone NOT NULL,
    CONSTRAINT approval_cases_check CHECK (((version >= 1) AND (cycle >= 1) AND (object_version >= 1) AND (current_step >= 0) AND (current_step <= jsonb_array_length(steps)) AND (jsonb_typeof(steps) = 'array'::text) AND ((jsonb_array_length(steps) >= 1) AND (jsonb_array_length(steps) <= 5)) AND ((status)::text = ANY ((ARRAY['pending'::character varying, 'approved'::character varying, 'rejected'::character varying, 'cancelled'::character varying, 'returned'::character varying])::text[])))),
    CONSTRAINT approval_cases_check1 CHECK (((((status)::text = 'pending'::text) AND (current_reviewers = ((steps -> current_step) -> 'reviewers'::text))) OR (((status)::text <> 'pending'::text) AND (current_reviewers = '[]'::jsonb))))
);


--
-- Name: approval_definitions; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.approval_definitions (
    id character varying(36) NOT NULL,
    branch_id character varying(36) NOT NULL,
    kind character varying(20) NOT NULL,
    version integer NOT NULL,
    active boolean NOT NULL,
    steps jsonb NOT NULL,
    actor_id character varying(36) NOT NULL,
    reason character varying(500) NOT NULL,
    created_at timestamp with time zone NOT NULL,
    CONSTRAINT approval_definitions_check CHECK (((version >= 1) AND ((kind)::text = ANY ((ARRAY['leave'::character varying, 'attendance'::character varying, 'profile'::character varying, 'task'::character varying, 'swap'::character varying])::text[])) AND (jsonb_typeof(steps) = 'array'::text) AND (jsonb_array_length(steps) <= 5) AND ((NOT active) OR (jsonb_array_length(steps) >= 1))))
);


--
-- Name: approved_work; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.approved_work (
    id character varying(36) NOT NULL,
    branch_id character varying(36) NOT NULL,
    employee_id character varying(36) NOT NULL,
    start_at timestamp with time zone NOT NULL,
    end_at timestamp with time zone NOT NULL,
    break_start timestamp with time zone,
    break_end timestamp with time zone,
    correction_id character varying(36) NOT NULL,
    approved_by character varying(36) NOT NULL,
    created_at timestamp with time zone NOT NULL,
    CONSTRAINT approved_work_check CHECK ((end_at > start_at)),
    CONSTRAINT approved_work_check1 CHECK ((((break_start IS NULL) AND (break_end IS NULL)) OR ((break_start IS NOT NULL) AND (break_end IS NOT NULL) AND (break_start >= start_at) AND (break_end <= end_at) AND (break_end > break_start) AND ((break_end - break_start) < (end_at - start_at)))))
);


--
-- Name: assignments; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.assignments (
    schedule_id character varying(36) NOT NULL,
    employee_id character varying(36) NOT NULL,
    shift_id character varying(36) NOT NULL,
    requirement_id character varying(36) NOT NULL,
    locked boolean NOT NULL,
    id character varying(36) NOT NULL
);


--
-- Name: attendance_challenges; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.attendance_challenges (
    user_id character varying(36) NOT NULL,
    branch_id character varying(36) NOT NULL,
    auth_session_id character varying(36) NOT NULL,
    purpose character varying(24) NOT NULL,
    nonce bytea NOT NULL,
    assignment_id character varying(36),
    attendance_session_id character varying(36),
    policy_id character varying(36),
    face_session_id character varying(120),
    expires_at timestamp with time zone NOT NULL,
    consumed_at timestamp with time zone,
    id character varying(36) NOT NULL
);


--
-- Name: attendance_credentials; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.attendance_credentials (
    id character varying(1024) NOT NULL,
    user_id character varying(36) NOT NULL,
    branch_id character varying(36) NOT NULL,
    public_key bytea NOT NULL,
    sign_count bigint NOT NULL,
    label character varying(80) NOT NULL,
    backed_up boolean NOT NULL,
    created_at timestamp with time zone NOT NULL,
    revoked_at timestamp with time zone
);


--
-- Name: attendance_events; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.attendance_events (
    session_id character varying(36) NOT NULL,
    challenge_id character varying(36),
    credential_id character varying(1024),
    actor_id character varying(36) NOT NULL,
    kind character varying(24) NOT NULL,
    server_time timestamp with time zone NOT NULL,
    proof jsonb NOT NULL,
    id character varying(36) NOT NULL,
    CONSTRAINT ck_attendance_event_kind CHECK (((kind)::text = ANY ((ARRAY['in'::character varying, 'out'::character varying, 'abandon'::character varying])::text[])))
);


--
-- Name: attendance_faces; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.attendance_faces (
    user_id character varying(36) NOT NULL,
    branch_id character varying(36) NOT NULL,
    employee_id character varying(36) NOT NULL,
    image_encrypted text,
    consent character varying(120) NOT NULL,
    status character varying(24) NOT NULL,
    version integer NOT NULL,
    reviewer_id character varying(36),
    reason character varying(500) NOT NULL,
    expires_at timestamp with time zone NOT NULL,
    created_at timestamp with time zone NOT NULL,
    id character varying(36) NOT NULL,
    CONSTRAINT attendance_faces_status_check CHECK (((status)::text = ANY ((ARRAY['pending'::character varying, 'approved'::character varying, 'revoked'::character varying, 'expired'::character varying])::text[]))),
    CONSTRAINT ck_attendance_face_independent CHECK (((reviewer_id IS NULL) OR ((reviewer_id)::text <> (user_id)::text))),
    CONSTRAINT ck_attendance_face_payload CHECK (((((status)::text = ANY ((ARRAY['pending'::character varying, 'approved'::character varying])::text[])) AND (image_encrypted IS NOT NULL)) OR (((status)::text = ANY ((ARRAY['revoked'::character varying, 'expired'::character varying])::text[])) AND (image_encrypted IS NULL))))
);


--
-- Name: attendance_policies; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.attendance_policies (
    branch_id character varying(36) NOT NULL,
    version integer NOT NULL,
    config jsonb NOT NULL,
    actor_id character varying(36) NOT NULL,
    reason character varying(500) NOT NULL,
    created_at timestamp with time zone NOT NULL,
    id character varying(36) NOT NULL
);


--
-- Name: attendance_sessions; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.attendance_sessions (
    branch_id character varying(36) NOT NULL,
    employee_id character varying(36) NOT NULL,
    user_id character varying(36) NOT NULL,
    assignment_id character varying(36) NOT NULL,
    start_at timestamp with time zone NOT NULL,
    end_at timestamp with time zone,
    status character varying(24) NOT NULL,
    correction_id character varying(36),
    version integer NOT NULL,
    id character varying(36) NOT NULL,
    CONSTRAINT attendance_sessions_check CHECK ((((status)::text = ANY ((ARRAY['open'::character varying, 'pending_review'::character varying, 'abandoned'::character varying])::text[])) AND ((((status)::text = 'open'::text) AND (end_at IS NULL)) OR (((status)::text <> 'open'::text) AND (end_at > start_at)))))
);


--
-- Name: audit; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.audit (
    branch_id character varying(36) NOT NULL,
    actor_id character varying(36) NOT NULL,
    action character varying(80) NOT NULL,
    resource_id character varying(36) NOT NULL,
    created_at timestamp with time zone NOT NULL,
    id character varying(36) NOT NULL
);


--
-- Name: auth_sessions; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.auth_sessions (
    user_id character varying(36) NOT NULL,
    refresh_hash character varying(64) NOT NULL,
    expires_at timestamp with time zone NOT NULL,
    revoked boolean NOT NULL,
    id character varying(36) NOT NULL,
    mfa_verified boolean DEFAULT false NOT NULL
);


--
-- Name: availability; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.availability (
    employee_id character varying(36) NOT NULL,
    period_id character varying(36) NOT NULL,
    start_at timestamp with time zone NOT NULL,
    end_at timestamp with time zone NOT NULL,
    id character varying(36) NOT NULL,
    CONSTRAINT availability_check CHECK ((end_at > start_at))
);


--
-- Name: branch_access_events; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.branch_access_events (
    id character varying(36) NOT NULL,
    branch_id character varying(36) NOT NULL,
    entity_kind character varying(16) NOT NULL,
    entity_id character varying(36) NOT NULL,
    version integer NOT NULL,
    actor_id character varying(36) NOT NULL,
    reason character varying(500) NOT NULL,
    snapshot jsonb NOT NULL,
    created_at timestamp with time zone NOT NULL,
    CONSTRAINT branch_access_events_entity_kind_check CHECK (((entity_kind)::text = ANY ((ARRAY['role'::character varying, 'grant'::character varying])::text[])))
);


--
-- Name: branch_access_grants; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.branch_access_grants (
    id character varying(36) NOT NULL,
    branch_id character varying(36) NOT NULL,
    role_id character varying(36) NOT NULL,
    user_id character varying(36) NOT NULL,
    department_id character varying(36),
    active boolean NOT NULL,
    version integer NOT NULL,
    granted_by character varying(36) NOT NULL,
    updated_at timestamp with time zone NOT NULL,
    CONSTRAINT branch_access_grants_version_check CHECK ((version > 0))
);


--
-- Name: branch_access_roles; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.branch_access_roles (
    id character varying(36) NOT NULL,
    branch_id character varying(36) NOT NULL,
    name character varying(80) NOT NULL,
    description character varying(1000) NOT NULL,
    permissions jsonb NOT NULL,
    active boolean NOT NULL,
    version integer NOT NULL,
    CONSTRAINT branch_access_roles_check CHECK (((jsonb_typeof(permissions) = 'array'::text) AND (jsonb_array_length(permissions) <= 40) AND (version > 0)))
);


--
-- Name: branch_managements; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.branch_managements (
    branch_id character varying(36) NOT NULL,
    user_id character varying(36) NOT NULL,
    granted_by character varying(36) NOT NULL,
    active boolean DEFAULT true NOT NULL,
    version integer DEFAULT 1 NOT NULL,
    updated_at timestamp with time zone DEFAULT now() NOT NULL
);


--
-- Name: branch_ownerships; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.branch_ownerships (
    branch_id character varying(36) NOT NULL,
    user_id character varying(36) NOT NULL
);


--
-- Name: branch_signing_certificates; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.branch_signing_certificates (
    branch_id character varying(36) NOT NULL,
    encrypted_bundle bytea,
    fingerprint character varying(64) NOT NULL,
    subject character varying(500) NOT NULL,
    not_after timestamp with time zone NOT NULL,
    version integer NOT NULL,
    updated_by character varying(36) NOT NULL
);


--
-- Name: branches; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.branches (
    name character varying(120) NOT NULL,
    revision integer NOT NULL,
    rest_minutes integer NOT NULL,
    daily_minutes integer NOT NULL,
    demo boolean NOT NULL,
    id character varying(36) NOT NULL,
    address character varying(240) DEFAULT ''::character varying NOT NULL,
    active boolean DEFAULT true NOT NULL,
    organization_id character varying(36),
    province character varying(80) DEFAULT ''::character varying NOT NULL,
    ward character varying(80) DEFAULT ''::character varying NOT NULL,
    address_detail character varying(160) DEFAULT ''::character varying NOT NULL,
    wifi_ssid character varying(32) DEFAULT ''::character varying NOT NULL,
    onboarding_pending boolean DEFAULT false NOT NULL
);


--
-- Name: candidate_events; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.candidate_events (
    id character varying(36) NOT NULL,
    candidate_id character varying(36) NOT NULL,
    actor_id character varying(36) NOT NULL,
    action character varying(20) NOT NULL,
    reason character varying(500) NOT NULL,
    version integer NOT NULL,
    created_at timestamp with time zone NOT NULL
);


--
-- Name: candidates; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.candidates (
    id character varying(36) NOT NULL,
    branch_id character varying(36) NOT NULL,
    post_id character varying(36) NOT NULL,
    channel_id character varying(36),
    name character varying(120) NOT NULL,
    email character varying(254),
    notes text NOT NULL,
    status character varying(20) NOT NULL,
    employee_id character varying(36),
    version integer NOT NULL,
    created_at timestamp with time zone NOT NULL,
    CONSTRAINT candidates_check CHECK ((((status)::text = 'hired'::text) = (employee_id IS NOT NULL))),
    CONSTRAINT candidates_status_check CHECK (((status)::text = ANY ((ARRAY['applied'::character varying, 'interview'::character varying, 'offered'::character varying, 'hired'::character varying, 'rejected'::character varying])::text[])))
);


--
-- Name: catalog_entries; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.catalog_entries (
    id character varying(36) NOT NULL,
    branch_id character varying(36) NOT NULL,
    kind character varying(16) NOT NULL,
    name character varying(80) NOT NULL,
    description character varying(1000) NOT NULL,
    active boolean NOT NULL,
    version integer NOT NULL,
    CONSTRAINT catalog_entries_kind_check CHECK (((kind)::text = ANY ((ARRAY['position'::character varying, 'level'::character varying, 'area'::character varying])::text[])))
);


--
-- Name: contract_events; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.contract_events (
    id character varying(36) NOT NULL,
    contract_id character varying(36) NOT NULL,
    revision integer NOT NULL,
    actor_id character varying(36) NOT NULL,
    action character varying(20) NOT NULL,
    reason character varying(500) NOT NULL,
    version integer NOT NULL,
    created_at timestamp with time zone NOT NULL
);


--
-- Name: contract_revisions; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.contract_revisions (
    id character varying(36) NOT NULL,
    contract_id character varying(36) NOT NULL,
    revision integer NOT NULL,
    template_revision_id character varying(36),
    title character varying(120) NOT NULL,
    body text NOT NULL,
    start_at timestamp with time zone NOT NULL,
    end_at timestamp with time zone,
    actor_id character varying(36) NOT NULL,
    created_at timestamp with time zone NOT NULL,
    CONSTRAINT contract_revisions_check CHECK (((end_at IS NULL) OR (end_at > start_at)))
);


--
-- Name: contract_template_revisions; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.contract_template_revisions (
    id character varying(36) NOT NULL,
    template_id character varying(36) NOT NULL,
    revision integer NOT NULL,
    title character varying(120) NOT NULL,
    body text NOT NULL,
    actor_id character varying(36) NOT NULL,
    created_at timestamp with time zone NOT NULL
);


--
-- Name: contract_templates; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.contract_templates (
    id character varying(36) NOT NULL,
    branch_id character varying(36) NOT NULL,
    kind character varying(20) NOT NULL,
    active boolean NOT NULL,
    version integer NOT NULL,
    CONSTRAINT contract_templates_kind_check CHECK (((kind)::text = ANY ((ARRAY['main'::character varying, 'addendum'::character varying])::text[])))
);


--
-- Name: departments; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.departments (
    id character varying(36) NOT NULL,
    organization_id character varying(36) NOT NULL,
    name character varying(80) NOT NULL,
    active boolean NOT NULL,
    version integer NOT NULL
);


--
-- Name: employee_skills; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.employee_skills (
    employee_id character varying(36) NOT NULL,
    skill_id character varying(36) NOT NULL,
    level integer NOT NULL,
    CONSTRAINT employee_skills_level_check CHECK (((level >= 1) AND (level <= 5)))
);


--
-- Name: employees; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.employees (
    branch_id character varying(36) NOT NULL,
    user_id character varying(36),
    code character varying(40) NOT NULL,
    name character varying(120) NOT NULL,
    "position" character varying(80) NOT NULL,
    active boolean NOT NULL,
    weekly_minutes integer NOT NULL,
    target_minutes integer NOT NULL,
    version integer NOT NULL,
    id character varying(36) NOT NULL,
    department_id character varying(36),
    employment_status character varying(20) DEFAULT 'unspecified'::character varying NOT NULL,
    position_id character varying(36),
    level_id character varying(36),
    area_id character varying(36),
    CONSTRAINT ck_employee_employment_status CHECK (((employment_status)::text = ANY ((ARRAY['unspecified'::character varying, 'probation'::character varying, 'permanent'::character varying, 'part_time'::character varying])::text[]))),
    CONSTRAINT employees_check CHECK (((weekly_minutes > 0) AND (target_minutes > 0) AND (target_minutes <= weekly_minutes)))
);


--
-- Name: employment_contracts; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.employment_contracts (
    id character varying(36) NOT NULL,
    branch_id character varying(36) NOT NULL,
    employee_id character varying(36) NOT NULL,
    kind character varying(20) NOT NULL,
    parent_id character varying(36),
    latest_revision integer NOT NULL,
    active_revision integer,
    ended boolean NOT NULL,
    version integer NOT NULL,
    created_at timestamp with time zone NOT NULL,
    CONSTRAINT employment_contracts_check CHECK ((((kind)::text = 'addendum'::text) = (parent_id IS NOT NULL))),
    CONSTRAINT employment_contracts_kind_check CHECK (((kind)::text = ANY ((ARRAY['main'::character varying, 'addendum'::character varying])::text[])))
);


--
-- Name: google_flows; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.google_flows (
    state_hash character varying(64) NOT NULL,
    cookie_hash character varying(64) NOT NULL,
    nonce_hash character varying(64) NOT NULL,
    encrypted_verifier bytea NOT NULL,
    purpose character varying(12) NOT NULL,
    stage character varying(12) NOT NULL,
    user_id character varying(36),
    session_id character varying(36),
    expires_at timestamp with time zone NOT NULL,
    subject_verified character varying(255),
    CONSTRAINT google_flows_check CHECK ((((purpose)::text = ANY ((ARRAY['login'::character varying, 'link'::character varying])::text[])) AND ((stage)::text = ANY ((ARRAY['started'::character varying, 'mfa'::character varying, 'complete'::character varying])::text[]))))
);


--
-- Name: google_identities; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.google_identities (
    subject character varying(255) NOT NULL,
    user_id character varying(36) NOT NULL,
    email character varying(254) NOT NULL,
    linked_at timestamp with time zone NOT NULL
);


--
-- Name: idempotency; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.idempotency (
    user_id character varying(36) NOT NULL,
    key character varying(100) NOT NULL,
    path character varying(160) NOT NULL,
    body_hash character varying(64) NOT NULL,
    response jsonb NOT NULL,
    created_at timestamp with time zone NOT NULL
);


--
-- Name: incident_collections; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.incident_collections (
    id character varying(36) NOT NULL,
    incident_id character varying(36) NOT NULL,
    recorded_by character varying(36) NOT NULL,
    amount_vnd bigint NOT NULL,
    reference character varying(120) NOT NULL,
    idempotency_key character varying(80) NOT NULL,
    created_at timestamp with time zone NOT NULL,
    CONSTRAINT incident_collections_amount_vnd_check CHECK ((amount_vnd > 0))
);


--
-- Name: incident_events; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.incident_events (
    id character varying(36) NOT NULL,
    incident_id character varying(36) NOT NULL,
    actor_id character varying(36) NOT NULL,
    action character varying(32) NOT NULL,
    reason text NOT NULL,
    version integer NOT NULL,
    created_at timestamp with time zone NOT NULL
);


--
-- Name: incidents; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.incidents (
    id character varying(36) NOT NULL,
    branch_id character varying(36) NOT NULL,
    employee_id character varying(36) NOT NULL,
    created_by character varying(36) NOT NULL,
    title character varying(160) NOT NULL,
    description text NOT NULL,
    occurred_at timestamp with time zone NOT NULL,
    estimated_vnd bigint NOT NULL,
    verified_vnd bigint NOT NULL,
    agreed_vnd bigint NOT NULL,
    status character varying(32) NOT NULL,
    version integer NOT NULL,
    created_at timestamp with time zone NOT NULL,
    CONSTRAINT incidents_check CHECK (((estimated_vnd >= 0) AND (verified_vnd >= 0) AND (agreed_vnd >= 0) AND (agreed_vnd <= verified_vnd))),
    CONSTRAINT incidents_status_check CHECK (((status)::text = ANY ((ARRAY['reported'::character varying, 'awaiting_response'::character varying, 'responded'::character varying, 'proposed'::character varying, 'resolved'::character varying, 'no_liability'::character varying, 'disputed'::character varying])::text[])))
);


--
-- Name: internal_post_events; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.internal_post_events (
    id character varying(36) NOT NULL,
    post_id character varying(36) NOT NULL,
    revision integer NOT NULL,
    version integer NOT NULL,
    actor_id character varying(36) NOT NULL,
    action character varying(20) NOT NULL,
    reason character varying(500) NOT NULL,
    created_at timestamp with time zone NOT NULL
);


--
-- Name: internal_posts; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.internal_posts (
    id character varying(36) NOT NULL,
    branch_id character varying(36) NOT NULL,
    kind character varying(20) NOT NULL,
    latest_revision integer NOT NULL,
    active_revision integer,
    archived boolean NOT NULL,
    version integer NOT NULL,
    created_at timestamp with time zone NOT NULL,
    CONSTRAINT internal_posts_kind_check CHECK (((kind)::text = ANY ((ARRAY['bulletin'::character varying, 'policy'::character varying])::text[])))
);


--
-- Name: internal_publications; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.internal_publications (
    id character varying(36) NOT NULL,
    revision_id character varying(36) NOT NULL,
    actor_id character varying(36) NOT NULL,
    created_at timestamp with time zone NOT NULL
);


--
-- Name: internal_reads; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.internal_reads (
    id character varying(36) NOT NULL,
    revision_id character varying(36) NOT NULL,
    user_id character varying(36) NOT NULL,
    created_at timestamp with time zone NOT NULL
);


--
-- Name: internal_revisions; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.internal_revisions (
    id character varying(36) NOT NULL,
    post_id character varying(36) NOT NULL,
    revision integer NOT NULL,
    title character varying(120) NOT NULL,
    body text NOT NULL,
    actor_id character varying(36) NOT NULL,
    created_at timestamp with time zone NOT NULL
);


--
-- Name: jobs; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.jobs (
    branch_id character varying(36) NOT NULL,
    schedule_id character varying(36) NOT NULL,
    owner_id character varying(36) NOT NULL,
    input_revision integer NOT NULL,
    schedule_version integer NOT NULL,
    status character varying(20) NOT NULL,
    snapshot jsonb NOT NULL,
    result jsonb,
    lease_until timestamp with time zone,
    attempts integer NOT NULL,
    created_at timestamp with time zone NOT NULL,
    id character varying(36) NOT NULL
);


--
-- Name: kpi_assessments; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.kpi_assessments (
    id character varying(36) NOT NULL,
    branch_id character varying(36) NOT NULL,
    employee_id character varying(36) NOT NULL,
    month character varying(7) NOT NULL,
    reference character varying(120) NOT NULL,
    criteria jsonb NOT NULL,
    score_bps integer NOT NULL,
    note character varying(3000) NOT NULL,
    status character varying(20) NOT NULL,
    version integer NOT NULL,
    idempotency_key character varying(80) NOT NULL,
    created_by character varying(36) NOT NULL,
    created_at timestamp with time zone NOT NULL,
    CONSTRAINT kpi_assessments_score_bps_check CHECK (((score_bps >= 0) AND (score_bps <= 10000))),
    CONSTRAINT kpi_assessments_status_check CHECK (((status)::text = ANY ((ARRAY['draft'::character varying, 'approved'::character varying, 'void'::character varying])::text[])))
);


--
-- Name: kpi_events; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.kpi_events (
    id character varying(36) NOT NULL,
    assessment_id character varying(36) NOT NULL,
    actor_id character varying(36) NOT NULL,
    action character varying(20) NOT NULL,
    reason character varying(500) NOT NULL,
    version integer NOT NULL,
    created_at timestamp with time zone NOT NULL
);


--
-- Name: leave_decisions; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.leave_decisions (
    id character varying(36) NOT NULL,
    request_id character varying(36) NOT NULL,
    actor_id character varying(36) NOT NULL,
    action character varying(20) NOT NULL,
    reason character varying(500) NOT NULL,
    version integer NOT NULL,
    created_at timestamp with time zone NOT NULL
);


--
-- Name: leave_requests; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.leave_requests (
    id character varying(36) NOT NULL,
    branch_id character varying(36) NOT NULL,
    employee_id character varying(36) NOT NULL,
    type_id character varying(36) NOT NULL,
    start_at timestamp with time zone NOT NULL,
    end_at timestamp with time zone NOT NULL,
    minutes integer NOT NULL,
    year integer NOT NULL,
    paid boolean NOT NULL,
    reason character varying(500) NOT NULL,
    status character varying(20) NOT NULL,
    version integer NOT NULL,
    decided_by character varying(36),
    decision_reason character varying(500) NOT NULL,
    created_at timestamp with time zone NOT NULL,
    CONSTRAINT leave_requests_check CHECK (((end_at > start_at) AND (minutes > 0))),
    CONSTRAINT leave_requests_status_check CHECK (((status)::text = ANY ((ARRAY['pending'::character varying, 'approved'::character varying, 'rejected'::character varying, 'cancelled'::character varying])::text[])))
);


--
-- Name: leave_types; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.leave_types (
    id character varying(36) NOT NULL,
    branch_id character varying(36) NOT NULL,
    name character varying(80) NOT NULL,
    paid boolean NOT NULL,
    annual_minutes integer,
    active boolean NOT NULL,
    version integer NOT NULL,
    CONSTRAINT leave_types_annual_minutes_check CHECK (((annual_minutes IS NULL) OR (annual_minutes >= 0)))
);


--
-- Name: notifications; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.notifications (
    user_id character varying(36) NOT NULL,
    message character varying(300) NOT NULL,
    read boolean NOT NULL,
    created_at timestamp with time zone NOT NULL,
    id character varying(36) NOT NULL
);


--
-- Name: organizations; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.organizations (
    id character varying(36) NOT NULL,
    owner_id character varying(36) NOT NULL,
    name character varying(120) NOT NULL,
    active boolean NOT NULL,
    version integer NOT NULL,
    created_at timestamp with time zone NOT NULL
);


--
-- Name: owner_activations; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.owner_activations (
    id character varying(36) NOT NULL,
    user_id character varying(36) NOT NULL,
    branch_id character varying(36) NOT NULL,
    issued_by character varying(36) NOT NULL,
    token_hash character varying(64) NOT NULL,
    expires_at timestamp with time zone NOT NULL,
    consumed_at timestamp with time zone
);


--
-- Name: password_recoveries; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.password_recoveries (
    id character varying(36) NOT NULL,
    user_id character varying(36) NOT NULL,
    branch_id character varying(36) NOT NULL,
    issued_by character varying(36) NOT NULL,
    token_hash character varying(64) NOT NULL,
    expires_at timestamp with time zone NOT NULL,
    consumed_at timestamp with time zone,
    reason character varying(200) DEFAULT ''::character varying NOT NULL
);


--
-- Name: payroll_payments; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.payroll_payments (
    id character varying(36) NOT NULL,
    payroll_id character varying(36) NOT NULL,
    amount_vnd bigint NOT NULL,
    method character varying(20) NOT NULL,
    reference character varying(120) NOT NULL,
    reason character varying(500) NOT NULL,
    idempotency_key character varying(80) NOT NULL,
    recorded_by character varying(36) NOT NULL,
    paid_at timestamp with time zone NOT NULL,
    created_at timestamp with time zone NOT NULL,
    CONSTRAINT payroll_payments_amount_vnd_check CHECK ((amount_vnd > 0)),
    CONSTRAINT payroll_payments_method_check CHECK (((method)::text = ANY ((ARRAY['cash'::character varying, 'bank_transfer'::character varying])::text[])))
);


--
-- Name: payroll_policies; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.payroll_policies (
    id character varying(36) NOT NULL,
    branch_id character varying(36) NOT NULL,
    kind character varying(24) NOT NULL,
    version integer NOT NULL,
    effective_day character varying(10) NOT NULL,
    active boolean NOT NULL,
    config jsonb NOT NULL,
    reference character varying(120) NOT NULL,
    reason character varying(1000) NOT NULL,
    created_by character varying(36) NOT NULL,
    idempotency_key character varying(80) NOT NULL,
    created_at timestamp with time zone NOT NULL,
    CONSTRAINT payroll_policies_version_check CHECK ((version > 0))
);


--
-- Name: payroll_policy_executions; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.payroll_policy_executions (
    id character varying(36) NOT NULL,
    policy_id character varying(36) NOT NULL,
    month character varying(7) NOT NULL,
    fingerprint character varying(64) NOT NULL,
    results jsonb NOT NULL,
    created_by character varying(36) NOT NULL,
    created_at timestamp with time zone NOT NULL
);


--
-- Name: payroll_voucher_events; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.payroll_voucher_events (
    id character varying(36) NOT NULL,
    voucher_id character varying(36) NOT NULL,
    actor_id character varying(36) NOT NULL,
    action character varying(20) NOT NULL,
    reason character varying(500) NOT NULL,
    checks jsonb NOT NULL,
    version integer NOT NULL,
    created_at timestamp with time zone NOT NULL
);


--
-- Name: payroll_vouchers; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.payroll_vouchers (
    id character varying(36) NOT NULL,
    branch_id character varying(36) NOT NULL,
    employee_id character varying(36) NOT NULL,
    month character varying(7) NOT NULL,
    kind character varying(20) NOT NULL,
    amount_vnd bigint NOT NULL,
    employer_vnd bigint NOT NULL,
    reference character varying(120) NOT NULL,
    reason character varying(1000) NOT NULL,
    details jsonb NOT NULL,
    incident_id character varying(36),
    assessment_id character varying(36),
    status character varying(24) NOT NULL,
    version integer NOT NULL,
    idempotency_key character varying(80) NOT NULL,
    created_by character varying(36) NOT NULL,
    created_at timestamp with time zone NOT NULL,
    CONSTRAINT payroll_vouchers_check CHECK (((amount_vnd >= 0) AND (amount_vnd <= '1000000000000'::bigint) AND (employer_vnd >= 0) AND (employer_vnd <= '1000000000000'::bigint))),
    CONSTRAINT payroll_vouchers_check1 CHECK ((((kind)::text = 'insurance'::text) OR (amount_vnd > 0))),
    CONSTRAINT payroll_vouchers_check2 CHECK ((((kind)::text = 'debit'::text) = (incident_id IS NOT NULL))),
    CONSTRAINT payroll_vouchers_check3 CHECK ((((kind)::text = 'performance'::text) = (assessment_id IS NOT NULL))),
    CONSTRAINT payroll_vouchers_kind_check CHECK (((kind)::text = ANY ((ARRAY['credit'::character varying, 'performance'::character varying, 'debit'::character varying, 'insurance'::character varying])::text[]))),
    CONSTRAINT payroll_vouchers_status_check CHECK (((status)::text = ANY ((ARRAY['draft'::character varying, 'pending_employee'::character varying, 'acknowledged'::character varying, 'approved'::character varying, 'rejected'::character varying, 'void'::character varying])::text[])))
);


--
-- Name: payrolls; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.payrolls (
    id character varying(36) NOT NULL,
    branch_id character varying(36) NOT NULL,
    employee_id character varying(36) NOT NULL,
    month character varying(7) NOT NULL,
    status character varying(20) NOT NULL,
    version integer NOT NULL,
    snapshot jsonb NOT NULL,
    total_vnd bigint NOT NULL,
    created_by character varying(36) NOT NULL,
    approved_by character varying(36),
    created_at timestamp with time zone NOT NULL,
    approved_at timestamp with time zone,
    CONSTRAINT payrolls_status_check CHECK (((status)::text = ANY ((ARRAY['draft'::character varying, 'approved'::character varying])::text[]))),
    CONSTRAINT payrolls_total_vnd_check CHECK ((total_vnd >= 0))
);


--
-- Name: periods; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.periods (
    branch_id character varying(36) NOT NULL,
    start_at timestamp with time zone NOT NULL,
    end_at timestamp with time zone NOT NULL,
    deadline timestamp with time zone NOT NULL,
    registration_open boolean NOT NULL,
    id character varying(36) NOT NULL,
    CONSTRAINT periods_check CHECK ((end_at > start_at))
);


--
-- Name: private_files; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.private_files (
    id character varying(36) NOT NULL,
    branch_id character varying(36) NOT NULL,
    employee_id character varying(36) NOT NULL,
    task_id character varying(36),
    contract_revision_id character varying(36),
    created_by character varying(36) NOT NULL,
    name character varying(160) NOT NULL,
    mime character varying(80) NOT NULL,
    size integer NOT NULL,
    sha256 character varying(64) NOT NULL,
    data bytea,
    version integer NOT NULL,
    created_at timestamp with time zone NOT NULL,
    expires_at timestamp with time zone NOT NULL,
    deleted_at timestamp with time zone,
    CONSTRAINT private_files_check CHECK (((task_id IS NOT NULL) <> (contract_revision_id IS NOT NULL))),
    CONSTRAINT private_files_check1 CHECK (((size > 0) AND (size <= 700000) AND (version >= 1))),
    CONSTRAINT private_files_check2 CHECK (((data IS NULL) = (deleted_at IS NOT NULL)))
);


--
-- Name: profile_events; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.profile_events (
    id character varying(36) NOT NULL,
    branch_id character varying(36) NOT NULL,
    employee_id character varying(36) NOT NULL,
    actor_id character varying(36) NOT NULL,
    before jsonb NOT NULL,
    after jsonb NOT NULL,
    reason character varying(500) NOT NULL,
    created_at timestamp with time zone NOT NULL
);


--
-- Name: profile_requests; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.profile_requests (
    id character varying(36) NOT NULL,
    branch_id character varying(36) NOT NULL,
    employee_id character varying(36) NOT NULL,
    name character varying(120) NOT NULL,
    employee_version integer NOT NULL,
    reason character varying(500) NOT NULL,
    status character varying(20) NOT NULL,
    version integer NOT NULL,
    decision_reason character varying(500) NOT NULL,
    decided_by character varying(36),
    created_at timestamp with time zone NOT NULL,
    CONSTRAINT profile_requests_status_check CHECK (((status)::text = ANY ((ARRAY['pending'::character varying, 'approved'::character varying, 'rejected'::character varying, 'cancelled'::character varying])::text[])))
);


--
-- Name: recruitment_channels; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.recruitment_channels (
    id character varying(36) NOT NULL,
    branch_id character varying(36) NOT NULL,
    name character varying(80) NOT NULL,
    active boolean NOT NULL,
    version integer NOT NULL
);


--
-- Name: recruitment_posts; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.recruitment_posts (
    id character varying(36) NOT NULL,
    branch_id character varying(36) NOT NULL,
    title character varying(120) NOT NULL,
    "position" character varying(80) NOT NULL,
    description text NOT NULL,
    slots integer NOT NULL,
    status character varying(20) NOT NULL,
    version integer NOT NULL,
    created_at timestamp with time zone NOT NULL,
    CONSTRAINT recruitment_posts_slots_check CHECK (((slots >= 1) AND (slots <= 1000))),
    CONSTRAINT recruitment_posts_status_check CHECK (((status)::text = ANY ((ARRAY['draft'::character varying, 'open'::character varying, 'closed'::character varying])::text[])))
);


--
-- Name: registrations; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.registrations (
    employee_id character varying(36) NOT NULL,
    shift_id character varying(36) NOT NULL
);


--
-- Name: requirements; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.requirements (
    shift_id character varying(36) NOT NULL,
    label character varying(80) NOT NULL,
    headcount integer NOT NULL,
    skills jsonb NOT NULL,
    id character varying(36) NOT NULL,
    CONSTRAINT requirements_headcount_check CHECK (((headcount >= 1) AND (headcount <= 50)))
);


--
-- Name: schedules; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.schedules (
    period_id character varying(36) NOT NULL,
    revision integer NOT NULL,
    version integer NOT NULL,
    input_revision integer NOT NULL,
    state character varying(20) NOT NULL,
    created_at timestamp with time zone NOT NULL,
    id character varying(36) NOT NULL,
    publication_snapshot jsonb,
    CONSTRAINT schedules_state_check CHECK (((state)::text = ANY ((ARRAY['draft'::character varying, 'published'::character varying, 'superseded'::character varying])::text[])))
);


--
-- Name: shift_templates; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.shift_templates (
    id character varying(36) NOT NULL,
    branch_id character varying(36) NOT NULL,
    name character varying(80) NOT NULL,
    start_minute integer NOT NULL,
    end_minute integer NOT NULL,
    requirements jsonb NOT NULL,
    version integer NOT NULL,
    CONSTRAINT shift_templates_check CHECK (((start_minute >= 0) AND (start_minute < 1440) AND (end_minute >= 0) AND (end_minute < 1440)))
);


--
-- Name: shifts; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.shifts (
    period_id character varying(36) NOT NULL,
    label character varying(80) NOT NULL,
    start_at timestamp with time zone NOT NULL,
    end_at timestamp with time zone NOT NULL,
    version integer NOT NULL,
    id character varying(36) NOT NULL,
    CONSTRAINT shifts_check CHECK ((end_at > start_at))
);


--
-- Name: signed_contract_pdfs; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.signed_contract_pdfs (
    revision_id character varying(36) NOT NULL,
    branch_id character varying(36) NOT NULL,
    actor_id character varying(36) NOT NULL,
    certificate_fingerprint character varying(64) NOT NULL,
    sha256 character varying(64) NOT NULL,
    data bytea NOT NULL,
    created_at timestamp with time zone NOT NULL,
    CONSTRAINT signed_contract_pdfs_data_check CHECK ((octet_length(data) <= 5000000))
);


--
-- Name: skills; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.skills (
    branch_id character varying(36) NOT NULL,
    name character varying(80) NOT NULL,
    id character varying(36) NOT NULL
);


--
-- Name: staff_task_events; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.staff_task_events (
    id character varying(36) NOT NULL,
    task_id character varying(36) NOT NULL,
    actor_id character varying(36) NOT NULL,
    action character varying(20) NOT NULL,
    reason character varying(500) NOT NULL,
    version integer NOT NULL,
    created_at timestamp with time zone NOT NULL
);


--
-- Name: staff_tasks; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.staff_tasks (
    id character varying(36) NOT NULL,
    branch_id character varying(36) NOT NULL,
    employee_id character varying(36) NOT NULL,
    created_by character varying(36) NOT NULL,
    title character varying(120) NOT NULL,
    description character varying(2000) NOT NULL,
    due_at timestamp with time zone NOT NULL,
    checklist jsonb NOT NULL,
    status character varying(20) NOT NULL,
    version integer NOT NULL,
    created_at timestamp with time zone NOT NULL,
    CONSTRAINT staff_tasks_status_check CHECK (((status)::text = ANY ((ARRAY['assigned'::character varying, 'submitted'::character varying, 'completed'::character varying, 'cancelled'::character varying])::text[])))
);


--
-- Name: swaps; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.swaps (
    branch_id character varying(36) NOT NULL,
    requester_id character varying(36) NOT NULL,
    recipient_id character varying(36) NOT NULL,
    source_id character varying(36) NOT NULL,
    target_id character varying(36) NOT NULL,
    status character varying(30) NOT NULL,
    reason character varying(500) NOT NULL,
    version integer NOT NULL,
    created_at timestamp with time zone NOT NULL,
    id character varying(36) NOT NULL
);


--
-- Name: task_occurrences; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.task_occurrences (
    id character varying(36) NOT NULL,
    rule_id character varying(36) NOT NULL,
    run_at timestamp with time zone NOT NULL,
    task_id character varying(36),
    status character varying(20) NOT NULL,
    created_at timestamp with time zone NOT NULL,
    CONSTRAINT task_occurrences_check CHECK ((((status)::text = 'created'::text) = (task_id IS NOT NULL))),
    CONSTRAINT task_occurrences_status_check CHECK (((status)::text = ANY ((ARRAY['created'::character varying, 'skipped'::character varying])::text[])))
);


--
-- Name: task_rules; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.task_rules (
    id character varying(36) NOT NULL,
    branch_id character varying(36) NOT NULL,
    employee_id character varying(36) NOT NULL,
    created_by character varying(36) NOT NULL,
    title character varying(120) NOT NULL,
    description character varying(2000) NOT NULL,
    checklist jsonb NOT NULL,
    weekdays jsonb NOT NULL,
    run_time character varying(5) NOT NULL,
    due_minutes integer NOT NULL,
    next_run_at timestamp with time zone NOT NULL,
    active boolean NOT NULL,
    version integer NOT NULL,
    last_result character varying(240) NOT NULL,
    CONSTRAINT task_rules_due_minutes_check CHECK (((due_minutes >= 1) AND (due_minutes <= 1440)))
);


--
-- Name: wage_rates; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.wage_rates (
    id character varying(36) NOT NULL,
    branch_id character varying(36) NOT NULL,
    employee_id character varying(36) NOT NULL,
    effective_day character varying(10) NOT NULL,
    hourly_vnd integer,
    created_by character varying(36) NOT NULL,
    reason character varying(500) NOT NULL,
    created_at timestamp with time zone NOT NULL,
    monthly_vnd bigint,
    CONSTRAINT ck_wage_basis CHECK ((((hourly_vnd IS NOT NULL) AND (monthly_vnd IS NULL)) OR ((hourly_vnd IS NULL) AND ((monthly_vnd >= 1) AND (monthly_vnd <= '1000000000000'::bigint))))),
    CONSTRAINT wage_rates_hourly_vnd_check CHECK (((hourly_vnd > 0) AND (hourly_vnd <= 100000000)))
);


--
-- Name: work_corrections; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.work_corrections (
    id character varying(36) NOT NULL,
    branch_id character varying(36) NOT NULL,
    employee_id character varying(36) NOT NULL,
    start_at timestamp with time zone NOT NULL,
    end_at timestamp with time zone NOT NULL,
    break_start timestamp with time zone,
    break_end timestamp with time zone,
    reason character varying(1000) NOT NULL,
    status character varying(20) NOT NULL,
    version integer NOT NULL,
    created_at timestamp with time zone NOT NULL,
    CONSTRAINT work_corrections_check CHECK (((end_at > start_at) AND (end_at <= (start_at + '24:00:00'::interval)))),
    CONSTRAINT work_corrections_check1 CHECK ((((break_start IS NULL) AND (break_end IS NULL)) OR ((break_start IS NOT NULL) AND (break_end IS NOT NULL) AND (break_start >= start_at) AND (break_end <= end_at) AND (break_end > break_start) AND ((break_end - break_start) < (end_at - start_at))))),
    CONSTRAINT work_corrections_status_check CHECK (((status)::text = ANY ((ARRAY['pending'::character varying, 'approved'::character varying, 'rejected'::character varying, 'cancelled'::character varying])::text[])))
);


--
-- Name: work_decisions; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.work_decisions (
    id character varying(36) NOT NULL,
    correction_id character varying(36) NOT NULL,
    actor_id character varying(36) NOT NULL,
    action character varying(20) NOT NULL,
    reason character varying(1000) NOT NULL,
    version integer NOT NULL,
    created_at timestamp with time zone NOT NULL
);


--
-- Name: account_invitations account_invitations_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.account_invitations
    ADD CONSTRAINT account_invitations_pkey PRIMARY KEY (id);


--
-- Name: account_invitations account_invitations_token_hash_key; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.account_invitations
    ADD CONSTRAINT account_invitations_token_hash_key UNIQUE (token_hash);


--
-- Name: active_assignments active_assignments_assignment_id_key; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.active_assignments
    ADD CONSTRAINT active_assignments_assignment_id_key UNIQUE (assignment_id);


--
-- Name: active_assignments active_assignments_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.active_assignments
    ADD CONSTRAINT active_assignments_pkey PRIMARY KEY (id);


--
-- Name: ai_usage ai_usage_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.ai_usage
    ADD CONSTRAINT ai_usage_pkey PRIMARY KEY (id);


--
-- Name: alembic_version alembic_version_pkc; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.alembic_version
    ADD CONSTRAINT alembic_version_pkc PRIMARY KEY (version_num);


--
-- Name: approval_case_events approval_case_events_case_id_version_key; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.approval_case_events
    ADD CONSTRAINT approval_case_events_case_id_version_key UNIQUE (case_id, version);


--
-- Name: approval_case_events approval_case_events_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.approval_case_events
    ADD CONSTRAINT approval_case_events_pkey PRIMARY KEY (id);


--
-- Name: approval_cases approval_cases_kind_object_id_cycle_key; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.approval_cases
    ADD CONSTRAINT approval_cases_kind_object_id_cycle_key UNIQUE (kind, object_id, cycle);


--
-- Name: approval_cases approval_cases_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.approval_cases
    ADD CONSTRAINT approval_cases_pkey PRIMARY KEY (id);


--
-- Name: approval_definitions approval_definitions_branch_id_kind_version_key; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.approval_definitions
    ADD CONSTRAINT approval_definitions_branch_id_kind_version_key UNIQUE (branch_id, kind, version);


--
-- Name: approval_definitions approval_definitions_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.approval_definitions
    ADD CONSTRAINT approval_definitions_pkey PRIMARY KEY (id);


--
-- Name: approved_work approved_work_correction_id_key; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.approved_work
    ADD CONSTRAINT approved_work_correction_id_key UNIQUE (correction_id);


--
-- Name: approved_work approved_work_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.approved_work
    ADD CONSTRAINT approved_work_pkey PRIMARY KEY (id);


--
-- Name: assignments assignments_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.assignments
    ADD CONSTRAINT assignments_pkey PRIMARY KEY (id);


--
-- Name: assignments assignments_schedule_id_employee_id_shift_id_key; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.assignments
    ADD CONSTRAINT assignments_schedule_id_employee_id_shift_id_key UNIQUE (schedule_id, employee_id, shift_id);


--
-- Name: attendance_challenges attendance_challenges_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.attendance_challenges
    ADD CONSTRAINT attendance_challenges_pkey PRIMARY KEY (id);


--
-- Name: attendance_credentials attendance_credentials_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.attendance_credentials
    ADD CONSTRAINT attendance_credentials_pkey PRIMARY KEY (id);


--
-- Name: attendance_events attendance_events_challenge_id_key; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.attendance_events
    ADD CONSTRAINT attendance_events_challenge_id_key UNIQUE (challenge_id);


--
-- Name: attendance_events attendance_events_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.attendance_events
    ADD CONSTRAINT attendance_events_pkey PRIMARY KEY (id);


--
-- Name: attendance_faces attendance_faces_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.attendance_faces
    ADD CONSTRAINT attendance_faces_pkey PRIMARY KEY (id);


--
-- Name: attendance_policies attendance_policies_branch_id_version_key; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.attendance_policies
    ADD CONSTRAINT attendance_policies_branch_id_version_key UNIQUE (branch_id, version);


--
-- Name: attendance_policies attendance_policies_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.attendance_policies
    ADD CONSTRAINT attendance_policies_pkey PRIMARY KEY (id);


--
-- Name: attendance_sessions attendance_sessions_correction_id_key; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.attendance_sessions
    ADD CONSTRAINT attendance_sessions_correction_id_key UNIQUE (correction_id);


--
-- Name: attendance_sessions attendance_sessions_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.attendance_sessions
    ADD CONSTRAINT attendance_sessions_pkey PRIMARY KEY (id);


--
-- Name: audit audit_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.audit
    ADD CONSTRAINT audit_pkey PRIMARY KEY (id);


--
-- Name: auth_sessions auth_sessions_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.auth_sessions
    ADD CONSTRAINT auth_sessions_pkey PRIMARY KEY (id);


--
-- Name: auth_sessions auth_sessions_refresh_hash_key; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.auth_sessions
    ADD CONSTRAINT auth_sessions_refresh_hash_key UNIQUE (refresh_hash);


--
-- Name: availability availability_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.availability
    ADD CONSTRAINT availability_pkey PRIMARY KEY (id);


--
-- Name: branch_access_events branch_access_events_entity_kind_entity_id_version_key; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.branch_access_events
    ADD CONSTRAINT branch_access_events_entity_kind_entity_id_version_key UNIQUE (entity_kind, entity_id, version);


--
-- Name: branch_access_events branch_access_events_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.branch_access_events
    ADD CONSTRAINT branch_access_events_pkey PRIMARY KEY (id);


--
-- Name: branch_access_grants branch_access_grants_branch_id_role_id_user_id_department_i_key; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.branch_access_grants
    ADD CONSTRAINT branch_access_grants_branch_id_role_id_user_id_department_i_key UNIQUE (branch_id, role_id, user_id, department_id);


--
-- Name: branch_access_grants branch_access_grants_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.branch_access_grants
    ADD CONSTRAINT branch_access_grants_pkey PRIMARY KEY (id);


--
-- Name: branch_access_roles branch_access_roles_branch_id_name_key; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.branch_access_roles
    ADD CONSTRAINT branch_access_roles_branch_id_name_key UNIQUE (branch_id, name);


--
-- Name: branch_access_roles branch_access_roles_id_branch_id_key; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.branch_access_roles
    ADD CONSTRAINT branch_access_roles_id_branch_id_key UNIQUE (id, branch_id);


--
-- Name: branch_access_roles branch_access_roles_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.branch_access_roles
    ADD CONSTRAINT branch_access_roles_pkey PRIMARY KEY (id);


--
-- Name: branch_managements branch_managements_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.branch_managements
    ADD CONSTRAINT branch_managements_pkey PRIMARY KEY (branch_id, user_id);


--
-- Name: branch_ownerships branch_ownerships_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.branch_ownerships
    ADD CONSTRAINT branch_ownerships_pkey PRIMARY KEY (branch_id);


--
-- Name: branch_signing_certificates branch_signing_certificates_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.branch_signing_certificates
    ADD CONSTRAINT branch_signing_certificates_pkey PRIMARY KEY (branch_id);


--
-- Name: branches branches_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.branches
    ADD CONSTRAINT branches_pkey PRIMARY KEY (id);


--
-- Name: candidate_events candidate_events_candidate_id_version_key; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.candidate_events
    ADD CONSTRAINT candidate_events_candidate_id_version_key UNIQUE (candidate_id, version);


--
-- Name: candidate_events candidate_events_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.candidate_events
    ADD CONSTRAINT candidate_events_pkey PRIMARY KEY (id);


--
-- Name: candidates candidates_employee_id_key; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.candidates
    ADD CONSTRAINT candidates_employee_id_key UNIQUE (employee_id);


--
-- Name: candidates candidates_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.candidates
    ADD CONSTRAINT candidates_pkey PRIMARY KEY (id);


--
-- Name: candidates candidates_post_id_email_key; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.candidates
    ADD CONSTRAINT candidates_post_id_email_key UNIQUE (post_id, email);


--
-- Name: catalog_entries catalog_entries_branch_id_kind_name_key; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.catalog_entries
    ADD CONSTRAINT catalog_entries_branch_id_kind_name_key UNIQUE (branch_id, kind, name);


--
-- Name: catalog_entries catalog_entries_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.catalog_entries
    ADD CONSTRAINT catalog_entries_pkey PRIMARY KEY (id);


--
-- Name: contract_events contract_events_contract_id_version_key; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.contract_events
    ADD CONSTRAINT contract_events_contract_id_version_key UNIQUE (contract_id, version);


--
-- Name: contract_events contract_events_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.contract_events
    ADD CONSTRAINT contract_events_pkey PRIMARY KEY (id);


--
-- Name: contract_revisions contract_revisions_contract_id_revision_key; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.contract_revisions
    ADD CONSTRAINT contract_revisions_contract_id_revision_key UNIQUE (contract_id, revision);


--
-- Name: contract_revisions contract_revisions_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.contract_revisions
    ADD CONSTRAINT contract_revisions_pkey PRIMARY KEY (id);


--
-- Name: contract_template_revisions contract_template_revisions_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.contract_template_revisions
    ADD CONSTRAINT contract_template_revisions_pkey PRIMARY KEY (id);


--
-- Name: contract_template_revisions contract_template_revisions_template_id_revision_key; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.contract_template_revisions
    ADD CONSTRAINT contract_template_revisions_template_id_revision_key UNIQUE (template_id, revision);


--
-- Name: contract_templates contract_templates_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.contract_templates
    ADD CONSTRAINT contract_templates_pkey PRIMARY KEY (id);


--
-- Name: departments departments_organization_id_name_key; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.departments
    ADD CONSTRAINT departments_organization_id_name_key UNIQUE (organization_id, name);


--
-- Name: departments departments_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.departments
    ADD CONSTRAINT departments_pkey PRIMARY KEY (id);


--
-- Name: employee_skills employee_skills_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.employee_skills
    ADD CONSTRAINT employee_skills_pkey PRIMARY KEY (employee_id, skill_id);


--
-- Name: employees employees_branch_id_code_key; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.employees
    ADD CONSTRAINT employees_branch_id_code_key UNIQUE (branch_id, code);


--
-- Name: employees employees_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.employees
    ADD CONSTRAINT employees_pkey PRIMARY KEY (id);


--
-- Name: employees employees_user_id_key; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.employees
    ADD CONSTRAINT employees_user_id_key UNIQUE (user_id);


--
-- Name: employment_contracts employment_contracts_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.employment_contracts
    ADD CONSTRAINT employment_contracts_pkey PRIMARY KEY (id);


--
-- Name: google_flows google_flows_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.google_flows
    ADD CONSTRAINT google_flows_pkey PRIMARY KEY (state_hash);


--
-- Name: google_identities google_identities_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.google_identities
    ADD CONSTRAINT google_identities_pkey PRIMARY KEY (subject);


--
-- Name: google_identities google_identities_user_id_key; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.google_identities
    ADD CONSTRAINT google_identities_user_id_key UNIQUE (user_id);


--
-- Name: idempotency idempotency_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.idempotency
    ADD CONSTRAINT idempotency_pkey PRIMARY KEY (user_id, key);


--
-- Name: incident_collections incident_collections_incident_id_idempotency_key_key; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.incident_collections
    ADD CONSTRAINT incident_collections_incident_id_idempotency_key_key UNIQUE (incident_id, idempotency_key);


--
-- Name: incident_collections incident_collections_incident_id_reference_key; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.incident_collections
    ADD CONSTRAINT incident_collections_incident_id_reference_key UNIQUE (incident_id, reference);


--
-- Name: incident_collections incident_collections_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.incident_collections
    ADD CONSTRAINT incident_collections_pkey PRIMARY KEY (id);


--
-- Name: incident_events incident_events_incident_id_version_key; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.incident_events
    ADD CONSTRAINT incident_events_incident_id_version_key UNIQUE (incident_id, version);


--
-- Name: incident_events incident_events_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.incident_events
    ADD CONSTRAINT incident_events_pkey PRIMARY KEY (id);


--
-- Name: incidents incidents_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.incidents
    ADD CONSTRAINT incidents_pkey PRIMARY KEY (id);


--
-- Name: internal_post_events internal_post_events_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.internal_post_events
    ADD CONSTRAINT internal_post_events_pkey PRIMARY KEY (id);


--
-- Name: internal_post_events internal_post_events_post_id_version_key; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.internal_post_events
    ADD CONSTRAINT internal_post_events_post_id_version_key UNIQUE (post_id, version);


--
-- Name: internal_posts internal_posts_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.internal_posts
    ADD CONSTRAINT internal_posts_pkey PRIMARY KEY (id);


--
-- Name: internal_publications internal_publications_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.internal_publications
    ADD CONSTRAINT internal_publications_pkey PRIMARY KEY (id);


--
-- Name: internal_publications internal_publications_revision_id_key; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.internal_publications
    ADD CONSTRAINT internal_publications_revision_id_key UNIQUE (revision_id);


--
-- Name: internal_reads internal_reads_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.internal_reads
    ADD CONSTRAINT internal_reads_pkey PRIMARY KEY (id);


--
-- Name: internal_reads internal_reads_revision_id_user_id_key; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.internal_reads
    ADD CONSTRAINT internal_reads_revision_id_user_id_key UNIQUE (revision_id, user_id);


--
-- Name: internal_revisions internal_revisions_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.internal_revisions
    ADD CONSTRAINT internal_revisions_pkey PRIMARY KEY (id);


--
-- Name: internal_revisions internal_revisions_post_id_revision_key; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.internal_revisions
    ADD CONSTRAINT internal_revisions_post_id_revision_key UNIQUE (post_id, revision);


--
-- Name: jobs jobs_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.jobs
    ADD CONSTRAINT jobs_pkey PRIMARY KEY (id);


--
-- Name: kpi_assessments kpi_assessments_branch_id_idempotency_key_key; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.kpi_assessments
    ADD CONSTRAINT kpi_assessments_branch_id_idempotency_key_key UNIQUE (branch_id, idempotency_key);


--
-- Name: kpi_assessments kpi_assessments_branch_id_reference_key; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.kpi_assessments
    ADD CONSTRAINT kpi_assessments_branch_id_reference_key UNIQUE (branch_id, reference);


--
-- Name: kpi_assessments kpi_assessments_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.kpi_assessments
    ADD CONSTRAINT kpi_assessments_pkey PRIMARY KEY (id);


--
-- Name: kpi_events kpi_events_assessment_id_version_key; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.kpi_events
    ADD CONSTRAINT kpi_events_assessment_id_version_key UNIQUE (assessment_id, version);


--
-- Name: kpi_events kpi_events_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.kpi_events
    ADD CONSTRAINT kpi_events_pkey PRIMARY KEY (id);


--
-- Name: leave_decisions leave_decisions_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.leave_decisions
    ADD CONSTRAINT leave_decisions_pkey PRIMARY KEY (id);


--
-- Name: leave_decisions leave_decisions_request_id_version_key; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.leave_decisions
    ADD CONSTRAINT leave_decisions_request_id_version_key UNIQUE (request_id, version);


--
-- Name: leave_requests leave_requests_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.leave_requests
    ADD CONSTRAINT leave_requests_pkey PRIMARY KEY (id);


--
-- Name: leave_types leave_types_branch_id_name_key; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.leave_types
    ADD CONSTRAINT leave_types_branch_id_name_key UNIQUE (branch_id, name);


--
-- Name: leave_types leave_types_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.leave_types
    ADD CONSTRAINT leave_types_pkey PRIMARY KEY (id);


--
-- Name: active_assignments no_active_overlap; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.active_assignments
    ADD CONSTRAINT no_active_overlap EXCLUDE USING gist (employee_id WITH =, tstzrange(start_at, end_at, '[)'::text) WITH &&);


--
-- Name: approved_work no_approved_work_overlap; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.approved_work
    ADD CONSTRAINT no_approved_work_overlap EXCLUDE USING gist (employee_id WITH =, tstzrange(start_at, end_at, '[)'::text) WITH &&);


--
-- Name: notifications notifications_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.notifications
    ADD CONSTRAINT notifications_pkey PRIMARY KEY (id);


--
-- Name: organizations organizations_owner_id_key; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.organizations
    ADD CONSTRAINT organizations_owner_id_key UNIQUE (owner_id);


--
-- Name: organizations organizations_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.organizations
    ADD CONSTRAINT organizations_pkey PRIMARY KEY (id);


--
-- Name: owner_activations owner_activations_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.owner_activations
    ADD CONSTRAINT owner_activations_pkey PRIMARY KEY (id);


--
-- Name: owner_activations owner_activations_token_hash_key; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.owner_activations
    ADD CONSTRAINT owner_activations_token_hash_key UNIQUE (token_hash);


--
-- Name: password_recoveries password_recoveries_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.password_recoveries
    ADD CONSTRAINT password_recoveries_pkey PRIMARY KEY (id);


--
-- Name: password_recoveries password_recoveries_token_hash_key; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.password_recoveries
    ADD CONSTRAINT password_recoveries_token_hash_key UNIQUE (token_hash);


--
-- Name: payroll_payments payroll_payments_payroll_id_idempotency_key_key; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.payroll_payments
    ADD CONSTRAINT payroll_payments_payroll_id_idempotency_key_key UNIQUE (payroll_id, idempotency_key);


--
-- Name: payroll_payments payroll_payments_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.payroll_payments
    ADD CONSTRAINT payroll_payments_pkey PRIMARY KEY (id);


--
-- Name: payroll_policies payroll_policies_branch_id_idempotency_key_key; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.payroll_policies
    ADD CONSTRAINT payroll_policies_branch_id_idempotency_key_key UNIQUE (branch_id, idempotency_key);


--
-- Name: payroll_policies payroll_policies_branch_id_kind_version_key; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.payroll_policies
    ADD CONSTRAINT payroll_policies_branch_id_kind_version_key UNIQUE (branch_id, kind, version);


--
-- Name: payroll_policies payroll_policies_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.payroll_policies
    ADD CONSTRAINT payroll_policies_pkey PRIMARY KEY (id);


--
-- Name: payroll_policy_executions payroll_policy_executions_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.payroll_policy_executions
    ADD CONSTRAINT payroll_policy_executions_pkey PRIMARY KEY (id);


--
-- Name: payroll_policy_executions payroll_policy_executions_policy_id_month_key; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.payroll_policy_executions
    ADD CONSTRAINT payroll_policy_executions_policy_id_month_key UNIQUE (policy_id, month);


--
-- Name: payroll_voucher_events payroll_voucher_events_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.payroll_voucher_events
    ADD CONSTRAINT payroll_voucher_events_pkey PRIMARY KEY (id);


--
-- Name: payroll_voucher_events payroll_voucher_events_voucher_id_version_key; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.payroll_voucher_events
    ADD CONSTRAINT payroll_voucher_events_voucher_id_version_key UNIQUE (voucher_id, version);


--
-- Name: payroll_vouchers payroll_vouchers_branch_id_idempotency_key_key; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.payroll_vouchers
    ADD CONSTRAINT payroll_vouchers_branch_id_idempotency_key_key UNIQUE (branch_id, idempotency_key);


--
-- Name: payroll_vouchers payroll_vouchers_branch_id_reference_key; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.payroll_vouchers
    ADD CONSTRAINT payroll_vouchers_branch_id_reference_key UNIQUE (branch_id, reference);


--
-- Name: payroll_vouchers payroll_vouchers_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.payroll_vouchers
    ADD CONSTRAINT payroll_vouchers_pkey PRIMARY KEY (id);


--
-- Name: payrolls payrolls_employee_id_month_key; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.payrolls
    ADD CONSTRAINT payrolls_employee_id_month_key UNIQUE (employee_id, month);


--
-- Name: payrolls payrolls_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.payrolls
    ADD CONSTRAINT payrolls_pkey PRIMARY KEY (id);


--
-- Name: periods periods_branch_id_start_at_key; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.periods
    ADD CONSTRAINT periods_branch_id_start_at_key UNIQUE (branch_id, start_at);


--
-- Name: periods periods_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.periods
    ADD CONSTRAINT periods_pkey PRIMARY KEY (id);


--
-- Name: private_files private_files_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.private_files
    ADD CONSTRAINT private_files_pkey PRIMARY KEY (id);


--
-- Name: profile_events profile_events_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.profile_events
    ADD CONSTRAINT profile_events_pkey PRIMARY KEY (id);


--
-- Name: profile_requests profile_requests_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.profile_requests
    ADD CONSTRAINT profile_requests_pkey PRIMARY KEY (id);


--
-- Name: recruitment_channels recruitment_channels_branch_id_name_key; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.recruitment_channels
    ADD CONSTRAINT recruitment_channels_branch_id_name_key UNIQUE (branch_id, name);


--
-- Name: recruitment_channels recruitment_channels_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.recruitment_channels
    ADD CONSTRAINT recruitment_channels_pkey PRIMARY KEY (id);


--
-- Name: recruitment_posts recruitment_posts_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.recruitment_posts
    ADD CONSTRAINT recruitment_posts_pkey PRIMARY KEY (id);


--
-- Name: registrations registrations_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.registrations
    ADD CONSTRAINT registrations_pkey PRIMARY KEY (employee_id, shift_id);


--
-- Name: requirements requirements_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.requirements
    ADD CONSTRAINT requirements_pkey PRIMARY KEY (id);


--
-- Name: schedules schedules_period_id_revision_key; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.schedules
    ADD CONSTRAINT schedules_period_id_revision_key UNIQUE (period_id, revision);


--
-- Name: schedules schedules_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.schedules
    ADD CONSTRAINT schedules_pkey PRIMARY KEY (id);


--
-- Name: shift_templates shift_templates_branch_id_name_key; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.shift_templates
    ADD CONSTRAINT shift_templates_branch_id_name_key UNIQUE (branch_id, name);


--
-- Name: shift_templates shift_templates_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.shift_templates
    ADD CONSTRAINT shift_templates_pkey PRIMARY KEY (id);


--
-- Name: shifts shifts_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.shifts
    ADD CONSTRAINT shifts_pkey PRIMARY KEY (id);


--
-- Name: signed_contract_pdfs signed_contract_pdfs_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.signed_contract_pdfs
    ADD CONSTRAINT signed_contract_pdfs_pkey PRIMARY KEY (revision_id);


--
-- Name: skills skills_branch_id_name_key; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.skills
    ADD CONSTRAINT skills_branch_id_name_key UNIQUE (branch_id, name);


--
-- Name: skills skills_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.skills
    ADD CONSTRAINT skills_pkey PRIMARY KEY (id);


--
-- Name: staff_task_events staff_task_events_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.staff_task_events
    ADD CONSTRAINT staff_task_events_pkey PRIMARY KEY (id);


--
-- Name: staff_task_events staff_task_events_task_id_version_key; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.staff_task_events
    ADD CONSTRAINT staff_task_events_task_id_version_key UNIQUE (task_id, version);


--
-- Name: staff_tasks staff_tasks_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.staff_tasks
    ADD CONSTRAINT staff_tasks_pkey PRIMARY KEY (id);


--
-- Name: swaps swaps_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.swaps
    ADD CONSTRAINT swaps_pkey PRIMARY KEY (id);


--
-- Name: task_occurrences task_occurrences_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.task_occurrences
    ADD CONSTRAINT task_occurrences_pkey PRIMARY KEY (id);


--
-- Name: task_occurrences task_occurrences_rule_id_run_at_key; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.task_occurrences
    ADD CONSTRAINT task_occurrences_rule_id_run_at_key UNIQUE (rule_id, run_at);


--
-- Name: task_occurrences task_occurrences_task_id_key; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.task_occurrences
    ADD CONSTRAINT task_occurrences_task_id_key UNIQUE (task_id);


--
-- Name: task_rules task_rules_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.task_rules
    ADD CONSTRAINT task_rules_pkey PRIMARY KEY (id);


--
-- Name: payroll_payments uq_payroll_payment_receipt; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.payroll_payments
    ADD CONSTRAINT uq_payroll_payment_receipt UNIQUE (payroll_id, method, reference);


--
-- Name: users users_login_key; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.users
    ADD CONSTRAINT users_login_key UNIQUE (login);


--
-- Name: users users_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.users
    ADD CONSTRAINT users_pkey PRIMARY KEY (id);


--
-- Name: wage_rates wage_rates_employee_id_effective_day_key; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.wage_rates
    ADD CONSTRAINT wage_rates_employee_id_effective_day_key UNIQUE (employee_id, effective_day);


--
-- Name: wage_rates wage_rates_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.wage_rates
    ADD CONSTRAINT wage_rates_pkey PRIMARY KEY (id);


--
-- Name: work_corrections work_corrections_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.work_corrections
    ADD CONSTRAINT work_corrections_pkey PRIMARY KEY (id);


--
-- Name: work_decisions work_decisions_correction_id_version_key; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.work_decisions
    ADD CONSTRAINT work_decisions_correction_id_version_key UNIQUE (correction_id, version);


--
-- Name: work_decisions work_decisions_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.work_decisions
    ADD CONSTRAINT work_decisions_pkey PRIMARY KEY (id);


--
-- Name: approval_case_pending; Type: INDEX; Schema: public; Owner: -
--

CREATE UNIQUE INDEX approval_case_pending ON public.approval_cases USING btree (kind, object_id) WHERE ((status)::text = 'pending'::text);


--
-- Name: ix_account_invitations_branch_id; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX ix_account_invitations_branch_id ON public.account_invitations USING btree (branch_id);


--
-- Name: ix_account_invitations_employee_id; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX ix_account_invitations_employee_id ON public.account_invitations USING btree (employee_id);


--
-- Name: ix_active_assignments_branch_id; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX ix_active_assignments_branch_id ON public.active_assignments USING btree (branch_id);


--
-- Name: ix_active_assignments_employee_id; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX ix_active_assignments_employee_id ON public.active_assignments USING btree (employee_id);


--
-- Name: ix_active_assignments_period_id; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX ix_active_assignments_period_id ON public.active_assignments USING btree (period_id);


--
-- Name: ix_approval_case_events_case_id; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX ix_approval_case_events_case_id ON public.approval_case_events USING btree (case_id);


--
-- Name: ix_approval_cases_branch_id; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX ix_approval_cases_branch_id ON public.approval_cases USING btree (branch_id);


--
-- Name: ix_approval_cases_object_id; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX ix_approval_cases_object_id ON public.approval_cases USING btree (object_id);


--
-- Name: ix_approval_definitions_branch_id; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX ix_approval_definitions_branch_id ON public.approval_definitions USING btree (branch_id);


--
-- Name: ix_approved_work_branch_id; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX ix_approved_work_branch_id ON public.approved_work USING btree (branch_id);


--
-- Name: ix_approved_work_employee_id; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX ix_approved_work_employee_id ON public.approved_work USING btree (employee_id);


--
-- Name: ix_assignments_employee_id; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX ix_assignments_employee_id ON public.assignments USING btree (employee_id);


--
-- Name: ix_assignments_schedule_id; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX ix_assignments_schedule_id ON public.assignments USING btree (schedule_id);


--
-- Name: ix_attendance_challenge_expiry; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX ix_attendance_challenge_expiry ON public.attendance_challenges USING btree (expires_at);


--
-- Name: ix_attendance_challenges_user_id; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX ix_attendance_challenges_user_id ON public.attendance_challenges USING btree (user_id);


--
-- Name: ix_attendance_credentials_user_id; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX ix_attendance_credentials_user_id ON public.attendance_credentials USING btree (user_id);


--
-- Name: ix_attendance_events_session_id; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX ix_attendance_events_session_id ON public.attendance_events USING btree (session_id);


--
-- Name: ix_attendance_faces_branch_id; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX ix_attendance_faces_branch_id ON public.attendance_faces USING btree (branch_id);


--
-- Name: ix_attendance_faces_user_id; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX ix_attendance_faces_user_id ON public.attendance_faces USING btree (user_id);


--
-- Name: ix_attendance_policies_branch_id; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX ix_attendance_policies_branch_id ON public.attendance_policies USING btree (branch_id);


--
-- Name: ix_attendance_sessions_branch_id; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX ix_attendance_sessions_branch_id ON public.attendance_sessions USING btree (branch_id);


--
-- Name: ix_attendance_sessions_employee_id; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX ix_attendance_sessions_employee_id ON public.attendance_sessions USING btree (employee_id);


--
-- Name: ix_attendance_sessions_user_id; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX ix_attendance_sessions_user_id ON public.attendance_sessions USING btree (user_id);


--
-- Name: ix_audit_branch_id; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX ix_audit_branch_id ON public.audit USING btree (branch_id);


--
-- Name: ix_auth_sessions_user_id; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX ix_auth_sessions_user_id ON public.auth_sessions USING btree (user_id);


--
-- Name: ix_availability_employee_id; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX ix_availability_employee_id ON public.availability USING btree (employee_id);


--
-- Name: ix_availability_period_id; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX ix_availability_period_id ON public.availability USING btree (period_id);


--
-- Name: ix_branch_access_events_branch_id; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX ix_branch_access_events_branch_id ON public.branch_access_events USING btree (branch_id);


--
-- Name: ix_branch_access_events_entity_id; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX ix_branch_access_events_entity_id ON public.branch_access_events USING btree (entity_id);


--
-- Name: ix_branch_access_grants_branch_id; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX ix_branch_access_grants_branch_id ON public.branch_access_grants USING btree (branch_id);


--
-- Name: ix_branch_access_grants_role_id; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX ix_branch_access_grants_role_id ON public.branch_access_grants USING btree (role_id);


--
-- Name: ix_branch_access_grants_user_id; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX ix_branch_access_grants_user_id ON public.branch_access_grants USING btree (user_id);


--
-- Name: ix_branch_access_roles_branch_id; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX ix_branch_access_roles_branch_id ON public.branch_access_roles USING btree (branch_id);


--
-- Name: ix_branch_managements_user_id; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX ix_branch_managements_user_id ON public.branch_managements USING btree (user_id);


--
-- Name: ix_branch_ownerships_user_id; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX ix_branch_ownerships_user_id ON public.branch_ownerships USING btree (user_id);


--
-- Name: ix_branches_organization_id; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX ix_branches_organization_id ON public.branches USING btree (organization_id);


--
-- Name: ix_candidate_events_candidate_id; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX ix_candidate_events_candidate_id ON public.candidate_events USING btree (candidate_id);


--
-- Name: ix_candidates_branch_id; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX ix_candidates_branch_id ON public.candidates USING btree (branch_id);


--
-- Name: ix_candidates_post_id; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX ix_candidates_post_id ON public.candidates USING btree (post_id);


--
-- Name: ix_catalog_entries_branch_id; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX ix_catalog_entries_branch_id ON public.catalog_entries USING btree (branch_id);


--
-- Name: ix_contract_events_contract_id; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX ix_contract_events_contract_id ON public.contract_events USING btree (contract_id);


--
-- Name: ix_contract_revisions_contract_id; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX ix_contract_revisions_contract_id ON public.contract_revisions USING btree (contract_id);


--
-- Name: ix_contract_template_revisions_template_id; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX ix_contract_template_revisions_template_id ON public.contract_template_revisions USING btree (template_id);


--
-- Name: ix_contract_templates_branch_id; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX ix_contract_templates_branch_id ON public.contract_templates USING btree (branch_id);


--
-- Name: ix_departments_organization_id; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX ix_departments_organization_id ON public.departments USING btree (organization_id);


--
-- Name: ix_employees_branch_id; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX ix_employees_branch_id ON public.employees USING btree (branch_id);


--
-- Name: ix_employment_contracts_branch_id; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX ix_employment_contracts_branch_id ON public.employment_contracts USING btree (branch_id);


--
-- Name: ix_employment_contracts_employee_id; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX ix_employment_contracts_employee_id ON public.employment_contracts USING btree (employee_id);


--
-- Name: ix_google_flows_expires_at; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX ix_google_flows_expires_at ON public.google_flows USING btree (expires_at);


--
-- Name: ix_incident_collections_incident_id; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX ix_incident_collections_incident_id ON public.incident_collections USING btree (incident_id);


--
-- Name: ix_incident_events_incident_id; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX ix_incident_events_incident_id ON public.incident_events USING btree (incident_id);


--
-- Name: ix_incidents_branch_id; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX ix_incidents_branch_id ON public.incidents USING btree (branch_id);


--
-- Name: ix_incidents_employee_id; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX ix_incidents_employee_id ON public.incidents USING btree (employee_id);


--
-- Name: ix_internal_post_events_post_id; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX ix_internal_post_events_post_id ON public.internal_post_events USING btree (post_id);


--
-- Name: ix_internal_posts_branch_id; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX ix_internal_posts_branch_id ON public.internal_posts USING btree (branch_id);


--
-- Name: ix_internal_reads_revision_id; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX ix_internal_reads_revision_id ON public.internal_reads USING btree (revision_id);


--
-- Name: ix_internal_revisions_post_id; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX ix_internal_revisions_post_id ON public.internal_revisions USING btree (post_id);


--
-- Name: ix_jobs_branch_id; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX ix_jobs_branch_id ON public.jobs USING btree (branch_id);


--
-- Name: ix_kpi_assessments_branch_id; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX ix_kpi_assessments_branch_id ON public.kpi_assessments USING btree (branch_id);


--
-- Name: ix_kpi_assessments_employee_id; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX ix_kpi_assessments_employee_id ON public.kpi_assessments USING btree (employee_id);


--
-- Name: ix_kpi_events_assessment_id; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX ix_kpi_events_assessment_id ON public.kpi_events USING btree (assessment_id);


--
-- Name: ix_leave_decisions_request_id; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX ix_leave_decisions_request_id ON public.leave_decisions USING btree (request_id);


--
-- Name: ix_leave_requests_branch_id; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX ix_leave_requests_branch_id ON public.leave_requests USING btree (branch_id);


--
-- Name: ix_leave_requests_employee_id; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX ix_leave_requests_employee_id ON public.leave_requests USING btree (employee_id);


--
-- Name: ix_leave_types_branch_id; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX ix_leave_types_branch_id ON public.leave_types USING btree (branch_id);


--
-- Name: ix_notifications_user_id; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX ix_notifications_user_id ON public.notifications USING btree (user_id);


--
-- Name: ix_owner_activations_user_id; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX ix_owner_activations_user_id ON public.owner_activations USING btree (user_id);


--
-- Name: ix_password_recoveries_user_id; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX ix_password_recoveries_user_id ON public.password_recoveries USING btree (user_id);


--
-- Name: ix_payroll_payments_payroll_id; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX ix_payroll_payments_payroll_id ON public.payroll_payments USING btree (payroll_id);


--
-- Name: ix_payroll_policies_branch_id; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX ix_payroll_policies_branch_id ON public.payroll_policies USING btree (branch_id);


--
-- Name: ix_payroll_policy_executions_policy_id; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX ix_payroll_policy_executions_policy_id ON public.payroll_policy_executions USING btree (policy_id);


--
-- Name: ix_payroll_voucher_events_voucher_id; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX ix_payroll_voucher_events_voucher_id ON public.payroll_voucher_events USING btree (voucher_id);


--
-- Name: ix_payroll_vouchers_branch_id; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX ix_payroll_vouchers_branch_id ON public.payroll_vouchers USING btree (branch_id);


--
-- Name: ix_payroll_vouchers_employee_id; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX ix_payroll_vouchers_employee_id ON public.payroll_vouchers USING btree (employee_id);


--
-- Name: ix_payroll_vouchers_incident_id; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX ix_payroll_vouchers_incident_id ON public.payroll_vouchers USING btree (incident_id);


--
-- Name: ix_payrolls_branch_id; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX ix_payrolls_branch_id ON public.payrolls USING btree (branch_id);


--
-- Name: ix_payrolls_employee_id; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX ix_payrolls_employee_id ON public.payrolls USING btree (employee_id);


--
-- Name: ix_periods_branch_id; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX ix_periods_branch_id ON public.periods USING btree (branch_id);


--
-- Name: ix_private_files_branch_id; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX ix_private_files_branch_id ON public.private_files USING btree (branch_id);


--
-- Name: ix_private_files_contract_revision_id; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX ix_private_files_contract_revision_id ON public.private_files USING btree (contract_revision_id);


--
-- Name: ix_private_files_expires_at; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX ix_private_files_expires_at ON public.private_files USING btree (expires_at);


--
-- Name: ix_private_files_task_id; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX ix_private_files_task_id ON public.private_files USING btree (task_id);


--
-- Name: ix_profile_events_branch_id; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX ix_profile_events_branch_id ON public.profile_events USING btree (branch_id);


--
-- Name: ix_profile_events_employee_id; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX ix_profile_events_employee_id ON public.profile_events USING btree (employee_id);


--
-- Name: ix_profile_requests_branch_id; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX ix_profile_requests_branch_id ON public.profile_requests USING btree (branch_id);


--
-- Name: ix_recruitment_channels_branch_id; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX ix_recruitment_channels_branch_id ON public.recruitment_channels USING btree (branch_id);


--
-- Name: ix_recruitment_posts_branch_id; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX ix_recruitment_posts_branch_id ON public.recruitment_posts USING btree (branch_id);


--
-- Name: ix_requirements_shift_id; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX ix_requirements_shift_id ON public.requirements USING btree (shift_id);


--
-- Name: ix_schedules_period_id; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX ix_schedules_period_id ON public.schedules USING btree (period_id);


--
-- Name: ix_shift_templates_branch_id; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX ix_shift_templates_branch_id ON public.shift_templates USING btree (branch_id);


--
-- Name: ix_shifts_period_id; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX ix_shifts_period_id ON public.shifts USING btree (period_id);


--
-- Name: ix_signed_contract_pdfs_branch_id; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX ix_signed_contract_pdfs_branch_id ON public.signed_contract_pdfs USING btree (branch_id);


--
-- Name: ix_staff_task_events_task_id; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX ix_staff_task_events_task_id ON public.staff_task_events USING btree (task_id);


--
-- Name: ix_staff_tasks_branch_id; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX ix_staff_tasks_branch_id ON public.staff_tasks USING btree (branch_id);


--
-- Name: ix_staff_tasks_employee_id; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX ix_staff_tasks_employee_id ON public.staff_tasks USING btree (employee_id);


--
-- Name: ix_swaps_branch_id; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX ix_swaps_branch_id ON public.swaps USING btree (branch_id);


--
-- Name: ix_task_occurrences_rule_id; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX ix_task_occurrences_rule_id ON public.task_occurrences USING btree (rule_id);


--
-- Name: ix_task_rules_branch_id; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX ix_task_rules_branch_id ON public.task_rules USING btree (branch_id);


--
-- Name: ix_task_rules_next_run_at; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX ix_task_rules_next_run_at ON public.task_rules USING btree (next_run_at);


--
-- Name: ix_users_branch_id; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX ix_users_branch_id ON public.users USING btree (branch_id);


--
-- Name: ix_wage_rates_branch_id; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX ix_wage_rates_branch_id ON public.wage_rates USING btree (branch_id);


--
-- Name: ix_wage_rates_employee_id; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX ix_wage_rates_employee_id ON public.wage_rates USING btree (employee_id);


--
-- Name: ix_work_corrections_branch_id; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX ix_work_corrections_branch_id ON public.work_corrections USING btree (branch_id);


--
-- Name: ix_work_corrections_employee_id; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX ix_work_corrections_employee_id ON public.work_corrections USING btree (employee_id);


--
-- Name: ix_work_decisions_correction_id; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX ix_work_decisions_correction_id ON public.work_decisions USING btree (correction_id);


--
-- Name: one_published_per_period; Type: INDEX; Schema: public; Owner: -
--

CREATE UNIQUE INDEX one_published_per_period ON public.schedules USING btree (period_id) WHERE ((state)::text = 'published'::text);


--
-- Name: uq_access_grant_branch_scope; Type: INDEX; Schema: public; Owner: -
--

CREATE UNIQUE INDEX uq_access_grant_branch_scope ON public.branch_access_grants USING btree (branch_id, role_id, user_id) WHERE (department_id IS NULL);


--
-- Name: uq_access_role_casefold; Type: INDEX; Schema: public; Owner: -
--

CREATE UNIQUE INDEX uq_access_role_casefold ON public.branch_access_roles USING btree (branch_id, lower((name)::text));


--
-- Name: uq_attendance_face_live; Type: INDEX; Schema: public; Owner: -
--

CREATE UNIQUE INDEX uq_attendance_face_live ON public.attendance_faces USING btree (user_id, branch_id) WHERE ((status)::text = ANY ((ARRAY['pending'::character varying, 'approved'::character varying])::text[]));


--
-- Name: uq_attendance_open_user; Type: INDEX; Schema: public; Owner: -
--

CREATE UNIQUE INDEX uq_attendance_open_user ON public.attendance_sessions USING btree (user_id) WHERE ((status)::text = 'open'::text);


--
-- Name: uq_catalog_casefold; Type: INDEX; Schema: public; Owner: -
--

CREATE UNIQUE INDEX uq_catalog_casefold ON public.catalog_entries USING btree (branch_id, kind, lower((name)::text));


--
-- Name: uq_insurance_approved_month; Type: INDEX; Schema: public; Owner: -
--

CREATE UNIQUE INDEX uq_insurance_approved_month ON public.payroll_vouchers USING btree (employee_id, month) WHERE (((kind)::text = 'insurance'::text) AND ((status)::text = 'approved'::text));


--
-- Name: uq_kpi_current_month; Type: INDEX; Schema: public; Owner: -
--

CREATE UNIQUE INDEX uq_kpi_current_month ON public.kpi_assessments USING btree (employee_id, month) WHERE ((status)::text <> 'void'::text);


--
-- Name: uq_pending_profile_request; Type: INDEX; Schema: public; Owner: -
--

CREATE UNIQUE INDEX uq_pending_profile_request ON public.profile_requests USING btree (employee_id) WHERE ((status)::text = 'pending'::text);


--
-- Name: uq_performance_assessment; Type: INDEX; Schema: public; Owner: -
--

CREATE UNIQUE INDEX uq_performance_assessment ON public.payroll_vouchers USING btree (assessment_id) WHERE (((kind)::text = 'performance'::text) AND ((status)::text <> ALL ((ARRAY['void'::character varying, 'rejected'::character varying])::text[])));


--
-- Name: branch_access_grants access_grant_scope; Type: TRIGGER; Schema: public; Owner: -
--

CREATE TRIGGER access_grant_scope BEFORE INSERT OR UPDATE ON public.branch_access_grants FOR EACH ROW EXECUTE FUNCTION public.guard_access_grant_scope();


--
-- Name: branch_access_grants access_identity; Type: TRIGGER; Schema: public; Owner: -
--

CREATE TRIGGER access_identity BEFORE DELETE OR UPDATE ON public.branch_access_grants FOR EACH ROW EXECUTE FUNCTION public.immutable_access_identity();


--
-- Name: branch_access_roles access_identity; Type: TRIGGER; Schema: public; Owner: -
--

CREATE TRIGGER access_identity BEFORE DELETE OR UPDATE ON public.branch_access_roles FOR EACH ROW EXECUTE FUNCTION public.immutable_access_identity();


--
-- Name: approval_cases approval_case_guard; Type: TRIGGER; Schema: public; Owner: -
--

CREATE TRIGGER approval_case_guard BEFORE INSERT OR DELETE OR UPDATE ON public.approval_cases FOR EACH ROW EXECUTE FUNCTION public.guard_approval_case();


--
-- Name: attendance_credentials attendance_credential_guard; Type: TRIGGER; Schema: public; Owner: -
--

CREATE TRIGGER attendance_credential_guard BEFORE DELETE OR UPDATE ON public.attendance_credentials FOR EACH ROW EXECUTE FUNCTION public.guard_attendance_credential();


--
-- Name: attendance_events attendance_event_scope; Type: TRIGGER; Schema: public; Owner: -
--

CREATE TRIGGER attendance_event_scope BEFORE INSERT ON public.attendance_events FOR EACH ROW EXECUTE FUNCTION public.guard_attendance_event();


--
-- Name: attendance_faces attendance_face_scope; Type: TRIGGER; Schema: public; Owner: -
--

CREATE TRIGGER attendance_face_scope BEFORE INSERT OR UPDATE ON public.attendance_faces FOR EACH ROW EXECUTE FUNCTION public.guard_attendance_face();


--
-- Name: attendance_sessions attendance_session_guard; Type: TRIGGER; Schema: public; Owner: -
--

CREATE TRIGGER attendance_session_guard BEFORE INSERT OR UPDATE ON public.attendance_sessions FOR EACH ROW EXECUTE FUNCTION public.guard_attendance_session();


--
-- Name: attendance_sessions attendance_session_no_delete; Type: TRIGGER; Schema: public; Owner: -
--

CREATE TRIGGER attendance_session_no_delete BEFORE DELETE ON public.attendance_sessions FOR EACH ROW EXECUTE FUNCTION public.immutable_attendance_evidence();


--
-- Name: employees employee_catalog_scope; Type: TRIGGER; Schema: public; Owner: -
--

CREATE TRIGGER employee_catalog_scope BEFORE INSERT OR UPDATE ON public.employees FOR EACH ROW EXECUTE FUNCTION public.validate_employee_catalog();


--
-- Name: kpi_assessments guard_kpi_source; Type: TRIGGER; Schema: public; Owner: -
--

CREATE TRIGGER guard_kpi_source BEFORE DELETE OR UPDATE ON public.kpi_assessments FOR EACH ROW EXECUTE FUNCTION public.guard_kpi_source();


--
-- Name: payroll_payments guard_payroll_payment; Type: TRIGGER; Schema: public; Owner: -
--

CREATE TRIGGER guard_payroll_payment BEFORE INSERT ON public.payroll_payments FOR EACH ROW EXECUTE FUNCTION public.guard_payroll_payment();


--
-- Name: payroll_vouchers guard_payroll_voucher; Type: TRIGGER; Schema: public; Owner: -
--

CREATE TRIGGER guard_payroll_voucher BEFORE INSERT OR DELETE OR UPDATE ON public.payroll_vouchers FOR EACH ROW EXECUTE FUNCTION public.guard_payroll_voucher();


--
-- Name: payrolls guard_pending_payroll_sources; Type: TRIGGER; Schema: public; Owner: -
--

CREATE TRIGGER guard_pending_payroll_sources BEFORE UPDATE ON public.payrolls FOR EACH ROW EXECUTE FUNCTION public.guard_pending_payroll_sources();


--
-- Name: branch_access_events immutable_access_event; Type: TRIGGER; Schema: public; Owner: -
--

CREATE TRIGGER immutable_access_event BEFORE DELETE OR UPDATE ON public.branch_access_events FOR EACH ROW EXECUTE FUNCTION public.immutable_access_event();


--
-- Name: approval_case_events immutable_approval_record; Type: TRIGGER; Schema: public; Owner: -
--

CREATE TRIGGER immutable_approval_record BEFORE DELETE OR UPDATE ON public.approval_case_events FOR EACH ROW EXECUTE FUNCTION public.immutable_approval_record();


--
-- Name: approval_definitions immutable_approval_record; Type: TRIGGER; Schema: public; Owner: -
--

CREATE TRIGGER immutable_approval_record BEFORE DELETE OR UPDATE ON public.approval_definitions FOR EACH ROW EXECUTE FUNCTION public.immutable_approval_record();


--
-- Name: approved_work immutable_approved_work; Type: TRIGGER; Schema: public; Owner: -
--

CREATE TRIGGER immutable_approved_work BEFORE DELETE OR UPDATE ON public.approved_work FOR EACH ROW EXECUTE FUNCTION public.preserve_work_evidence();


--
-- Name: attendance_events immutable_attendance_evidence; Type: TRIGGER; Schema: public; Owner: -
--

CREATE TRIGGER immutable_attendance_evidence BEFORE DELETE OR UPDATE ON public.attendance_events FOR EACH ROW EXECUTE FUNCTION public.immutable_attendance_evidence();


--
-- Name: attendance_policies immutable_attendance_evidence; Type: TRIGGER; Schema: public; Owner: -
--

CREATE TRIGGER immutable_attendance_evidence BEFORE DELETE OR UPDATE ON public.attendance_policies FOR EACH ROW EXECUTE FUNCTION public.immutable_attendance_evidence();


--
-- Name: payrolls immutable_closed_payroll; Type: TRIGGER; Schema: public; Owner: -
--

CREATE TRIGGER immutable_closed_payroll BEFORE DELETE OR UPDATE ON public.payrolls FOR EACH ROW EXECUTE FUNCTION public.preserve_closed_payroll();


--
-- Name: contract_events immutable_contract_events; Type: TRIGGER; Schema: public; Owner: -
--

CREATE TRIGGER immutable_contract_events BEFORE DELETE OR UPDATE ON public.contract_events FOR EACH ROW EXECUTE FUNCTION public.reject_contract_revision_change();


--
-- Name: contract_revisions immutable_contract_revisions; Type: TRIGGER; Schema: public; Owner: -
--

CREATE TRIGGER immutable_contract_revisions BEFORE DELETE OR UPDATE ON public.contract_revisions FOR EACH ROW EXECUTE FUNCTION public.reject_contract_revision_change();


--
-- Name: contract_template_revisions immutable_contract_template_revisions; Type: TRIGGER; Schema: public; Owner: -
--

CREATE TRIGGER immutable_contract_template_revisions BEFORE DELETE OR UPDATE ON public.contract_template_revisions FOR EACH ROW EXECUTE FUNCTION public.reject_contract_revision_change();


--
-- Name: incident_collections immutable_incident_collections; Type: TRIGGER; Schema: public; Owner: -
--

CREATE TRIGGER immutable_incident_collections BEFORE DELETE OR UPDATE ON public.incident_collections FOR EACH ROW EXECUTE FUNCTION public.protect_incident_ledger();


--
-- Name: incident_events immutable_incident_events; Type: TRIGGER; Schema: public; Owner: -
--

CREATE TRIGGER immutable_incident_events BEFORE DELETE OR UPDATE ON public.incident_events FOR EACH ROW EXECUTE FUNCTION public.protect_incident_ledger();


--
-- Name: internal_post_events immutable_internal_post_events; Type: TRIGGER; Schema: public; Owner: -
--

CREATE TRIGGER immutable_internal_post_events BEFORE DELETE OR UPDATE ON public.internal_post_events FOR EACH ROW EXECUTE FUNCTION public.reject_internal_content_change();


--
-- Name: internal_publications immutable_internal_publications; Type: TRIGGER; Schema: public; Owner: -
--

CREATE TRIGGER immutable_internal_publications BEFORE DELETE OR UPDATE ON public.internal_publications FOR EACH ROW EXECUTE FUNCTION public.reject_internal_content_change();


--
-- Name: internal_reads immutable_internal_reads; Type: TRIGGER; Schema: public; Owner: -
--

CREATE TRIGGER immutable_internal_reads BEFORE DELETE OR UPDATE ON public.internal_reads FOR EACH ROW EXECUTE FUNCTION public.reject_internal_content_change();


--
-- Name: internal_revisions immutable_internal_revisions; Type: TRIGGER; Schema: public; Owner: -
--

CREATE TRIGGER immutable_internal_revisions BEFORE DELETE OR UPDATE ON public.internal_revisions FOR EACH ROW EXECUTE FUNCTION public.reject_internal_content_change();


--
-- Name: kpi_events immutable_kpi_events; Type: TRIGGER; Schema: public; Owner: -
--

CREATE TRIGGER immutable_kpi_events BEFORE DELETE OR UPDATE ON public.kpi_events FOR EACH ROW EXECUTE FUNCTION public.preserve_payroll_source_event();


--
-- Name: payroll_payments immutable_payroll_payments; Type: TRIGGER; Schema: public; Owner: -
--

CREATE TRIGGER immutable_payroll_payments BEFORE DELETE OR UPDATE ON public.payroll_payments FOR EACH ROW EXECUTE FUNCTION public.preserve_work_evidence();


--
-- Name: payroll_policies immutable_payroll_policies; Type: TRIGGER; Schema: public; Owner: -
--

CREATE TRIGGER immutable_payroll_policies BEFORE DELETE OR UPDATE ON public.payroll_policies FOR EACH ROW EXECUTE FUNCTION public.reject_payroll_policy_change();


--
-- Name: payroll_policy_executions immutable_payroll_policy_executions; Type: TRIGGER; Schema: public; Owner: -
--

CREATE TRIGGER immutable_payroll_policy_executions BEFORE DELETE OR UPDATE ON public.payroll_policy_executions FOR EACH ROW EXECUTE FUNCTION public.reject_payroll_policy_change();


--
-- Name: payroll_voucher_events immutable_payroll_voucher_events; Type: TRIGGER; Schema: public; Owner: -
--

CREATE TRIGGER immutable_payroll_voucher_events BEFORE DELETE OR UPDATE ON public.payroll_voucher_events FOR EACH ROW EXECUTE FUNCTION public.preserve_payroll_source_event();


--
-- Name: wage_rates immutable_wage_rates; Type: TRIGGER; Schema: public; Owner: -
--

CREATE TRIGGER immutable_wage_rates BEFORE DELETE OR UPDATE ON public.wage_rates FOR EACH ROW EXECUTE FUNCTION public.preserve_work_evidence();


--
-- Name: work_decisions immutable_work_decisions; Type: TRIGGER; Schema: public; Owner: -
--

CREATE TRIGGER immutable_work_decisions BEFORE DELETE OR UPDATE ON public.work_decisions FOR EACH ROW EXECUTE FUNCTION public.preserve_work_evidence();


--
-- Name: incident_collections incident_collection_balance; Type: TRIGGER; Schema: public; Owner: -
--

CREATE TRIGGER incident_collection_balance BEFORE INSERT ON public.incident_collections FOR EACH ROW EXECUTE FUNCTION public.check_incident_collection();


--
-- Name: private_files private_file_guard; Type: TRIGGER; Schema: public; Owner: -
--

CREATE TRIGGER private_file_guard BEFORE INSERT OR DELETE OR UPDATE ON public.private_files FOR EACH ROW EXECUTE FUNCTION public.guard_private_file();


--
-- Name: signed_contract_pdfs signed_pdf_guard; Type: TRIGGER; Schema: public; Owner: -
--

CREATE TRIGGER signed_pdf_guard BEFORE INSERT OR DELETE OR UPDATE ON public.signed_contract_pdfs FOR EACH ROW EXECUTE FUNCTION public.guard_signed_contract_pdf();


--
-- Name: account_invitations account_invitations_branch_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.account_invitations
    ADD CONSTRAINT account_invitations_branch_id_fkey FOREIGN KEY (branch_id) REFERENCES public.branches(id);


--
-- Name: account_invitations account_invitations_employee_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.account_invitations
    ADD CONSTRAINT account_invitations_employee_id_fkey FOREIGN KEY (employee_id) REFERENCES public.employees(id);


--
-- Name: account_invitations account_invitations_issued_by_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.account_invitations
    ADD CONSTRAINT account_invitations_issued_by_fkey FOREIGN KEY (issued_by) REFERENCES public.users(id);


--
-- Name: active_assignments active_assignments_assignment_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.active_assignments
    ADD CONSTRAINT active_assignments_assignment_id_fkey FOREIGN KEY (assignment_id) REFERENCES public.assignments(id);


--
-- Name: active_assignments active_assignments_branch_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.active_assignments
    ADD CONSTRAINT active_assignments_branch_id_fkey FOREIGN KEY (branch_id) REFERENCES public.branches(id);


--
-- Name: active_assignments active_assignments_employee_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.active_assignments
    ADD CONSTRAINT active_assignments_employee_id_fkey FOREIGN KEY (employee_id) REFERENCES public.employees(id);


--
-- Name: active_assignments active_assignments_period_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.active_assignments
    ADD CONSTRAINT active_assignments_period_id_fkey FOREIGN KEY (period_id) REFERENCES public.periods(id);


--
-- Name: ai_usage ai_usage_branch_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.ai_usage
    ADD CONSTRAINT ai_usage_branch_id_fkey FOREIGN KEY (branch_id) REFERENCES public.branches(id);


--
-- Name: approval_case_events approval_case_events_actor_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.approval_case_events
    ADD CONSTRAINT approval_case_events_actor_id_fkey FOREIGN KEY (actor_id) REFERENCES public.users(id);


--
-- Name: approval_case_events approval_case_events_case_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.approval_case_events
    ADD CONSTRAINT approval_case_events_case_id_fkey FOREIGN KEY (case_id) REFERENCES public.approval_cases(id);


--
-- Name: approval_cases approval_cases_branch_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.approval_cases
    ADD CONSTRAINT approval_cases_branch_id_fkey FOREIGN KEY (branch_id) REFERENCES public.branches(id);


--
-- Name: approval_cases approval_cases_definition_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.approval_cases
    ADD CONSTRAINT approval_cases_definition_id_fkey FOREIGN KEY (definition_id) REFERENCES public.approval_definitions(id);


--
-- Name: approval_cases approval_cases_employee_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.approval_cases
    ADD CONSTRAINT approval_cases_employee_id_fkey FOREIGN KEY (employee_id) REFERENCES public.employees(id);


--
-- Name: approval_definitions approval_definitions_actor_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.approval_definitions
    ADD CONSTRAINT approval_definitions_actor_id_fkey FOREIGN KEY (actor_id) REFERENCES public.users(id);


--
-- Name: approval_definitions approval_definitions_branch_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.approval_definitions
    ADD CONSTRAINT approval_definitions_branch_id_fkey FOREIGN KEY (branch_id) REFERENCES public.branches(id);


--
-- Name: approved_work approved_work_approved_by_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.approved_work
    ADD CONSTRAINT approved_work_approved_by_fkey FOREIGN KEY (approved_by) REFERENCES public.users(id);


--
-- Name: approved_work approved_work_branch_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.approved_work
    ADD CONSTRAINT approved_work_branch_id_fkey FOREIGN KEY (branch_id) REFERENCES public.branches(id);


--
-- Name: approved_work approved_work_correction_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.approved_work
    ADD CONSTRAINT approved_work_correction_id_fkey FOREIGN KEY (correction_id) REFERENCES public.work_corrections(id);


--
-- Name: approved_work approved_work_employee_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.approved_work
    ADD CONSTRAINT approved_work_employee_id_fkey FOREIGN KEY (employee_id) REFERENCES public.employees(id);


--
-- Name: assignments assignments_employee_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.assignments
    ADD CONSTRAINT assignments_employee_id_fkey FOREIGN KEY (employee_id) REFERENCES public.employees(id);


--
-- Name: assignments assignments_requirement_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.assignments
    ADD CONSTRAINT assignments_requirement_id_fkey FOREIGN KEY (requirement_id) REFERENCES public.requirements(id);


--
-- Name: assignments assignments_schedule_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.assignments
    ADD CONSTRAINT assignments_schedule_id_fkey FOREIGN KEY (schedule_id) REFERENCES public.schedules(id);


--
-- Name: assignments assignments_shift_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.assignments
    ADD CONSTRAINT assignments_shift_id_fkey FOREIGN KEY (shift_id) REFERENCES public.shifts(id);


--
-- Name: attendance_challenges attendance_challenges_assignment_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.attendance_challenges
    ADD CONSTRAINT attendance_challenges_assignment_id_fkey FOREIGN KEY (assignment_id) REFERENCES public.assignments(id);


--
-- Name: attendance_challenges attendance_challenges_auth_session_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.attendance_challenges
    ADD CONSTRAINT attendance_challenges_auth_session_id_fkey FOREIGN KEY (auth_session_id) REFERENCES public.auth_sessions(id);


--
-- Name: attendance_challenges attendance_challenges_branch_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.attendance_challenges
    ADD CONSTRAINT attendance_challenges_branch_id_fkey FOREIGN KEY (branch_id) REFERENCES public.branches(id);


--
-- Name: attendance_challenges attendance_challenges_policy_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.attendance_challenges
    ADD CONSTRAINT attendance_challenges_policy_id_fkey FOREIGN KEY (policy_id) REFERENCES public.attendance_policies(id);


--
-- Name: attendance_challenges attendance_challenges_user_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.attendance_challenges
    ADD CONSTRAINT attendance_challenges_user_id_fkey FOREIGN KEY (user_id) REFERENCES public.users(id);


--
-- Name: attendance_credentials attendance_credentials_branch_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.attendance_credentials
    ADD CONSTRAINT attendance_credentials_branch_id_fkey FOREIGN KEY (branch_id) REFERENCES public.branches(id);


--
-- Name: attendance_credentials attendance_credentials_user_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.attendance_credentials
    ADD CONSTRAINT attendance_credentials_user_id_fkey FOREIGN KEY (user_id) REFERENCES public.users(id);


--
-- Name: attendance_events attendance_events_actor_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.attendance_events
    ADD CONSTRAINT attendance_events_actor_id_fkey FOREIGN KEY (actor_id) REFERENCES public.users(id);


--
-- Name: attendance_events attendance_events_challenge_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.attendance_events
    ADD CONSTRAINT attendance_events_challenge_id_fkey FOREIGN KEY (challenge_id) REFERENCES public.attendance_challenges(id);


--
-- Name: attendance_events attendance_events_credential_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.attendance_events
    ADD CONSTRAINT attendance_events_credential_id_fkey FOREIGN KEY (credential_id) REFERENCES public.attendance_credentials(id);


--
-- Name: attendance_events attendance_events_session_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.attendance_events
    ADD CONSTRAINT attendance_events_session_id_fkey FOREIGN KEY (session_id) REFERENCES public.attendance_sessions(id);


--
-- Name: attendance_faces attendance_faces_branch_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.attendance_faces
    ADD CONSTRAINT attendance_faces_branch_id_fkey FOREIGN KEY (branch_id) REFERENCES public.branches(id);


--
-- Name: attendance_faces attendance_faces_employee_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.attendance_faces
    ADD CONSTRAINT attendance_faces_employee_id_fkey FOREIGN KEY (employee_id) REFERENCES public.employees(id);


--
-- Name: attendance_faces attendance_faces_reviewer_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.attendance_faces
    ADD CONSTRAINT attendance_faces_reviewer_id_fkey FOREIGN KEY (reviewer_id) REFERENCES public.users(id);


--
-- Name: attendance_faces attendance_faces_user_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.attendance_faces
    ADD CONSTRAINT attendance_faces_user_id_fkey FOREIGN KEY (user_id) REFERENCES public.users(id);


--
-- Name: attendance_policies attendance_policies_actor_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.attendance_policies
    ADD CONSTRAINT attendance_policies_actor_id_fkey FOREIGN KEY (actor_id) REFERENCES public.users(id);


--
-- Name: attendance_policies attendance_policies_branch_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.attendance_policies
    ADD CONSTRAINT attendance_policies_branch_id_fkey FOREIGN KEY (branch_id) REFERENCES public.branches(id);


--
-- Name: attendance_sessions attendance_sessions_assignment_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.attendance_sessions
    ADD CONSTRAINT attendance_sessions_assignment_id_fkey FOREIGN KEY (assignment_id) REFERENCES public.assignments(id);


--
-- Name: attendance_sessions attendance_sessions_branch_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.attendance_sessions
    ADD CONSTRAINT attendance_sessions_branch_id_fkey FOREIGN KEY (branch_id) REFERENCES public.branches(id);


--
-- Name: attendance_sessions attendance_sessions_correction_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.attendance_sessions
    ADD CONSTRAINT attendance_sessions_correction_id_fkey FOREIGN KEY (correction_id) REFERENCES public.work_corrections(id);


--
-- Name: attendance_sessions attendance_sessions_employee_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.attendance_sessions
    ADD CONSTRAINT attendance_sessions_employee_id_fkey FOREIGN KEY (employee_id) REFERENCES public.employees(id);


--
-- Name: attendance_sessions attendance_sessions_user_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.attendance_sessions
    ADD CONSTRAINT attendance_sessions_user_id_fkey FOREIGN KEY (user_id) REFERENCES public.users(id);


--
-- Name: audit audit_actor_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.audit
    ADD CONSTRAINT audit_actor_id_fkey FOREIGN KEY (actor_id) REFERENCES public.users(id);


--
-- Name: audit audit_branch_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.audit
    ADD CONSTRAINT audit_branch_id_fkey FOREIGN KEY (branch_id) REFERENCES public.branches(id);


--
-- Name: auth_sessions auth_sessions_user_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.auth_sessions
    ADD CONSTRAINT auth_sessions_user_id_fkey FOREIGN KEY (user_id) REFERENCES public.users(id);


--
-- Name: availability availability_employee_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.availability
    ADD CONSTRAINT availability_employee_id_fkey FOREIGN KEY (employee_id) REFERENCES public.employees(id);


--
-- Name: availability availability_period_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.availability
    ADD CONSTRAINT availability_period_id_fkey FOREIGN KEY (period_id) REFERENCES public.periods(id);


--
-- Name: branch_access_events branch_access_events_actor_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.branch_access_events
    ADD CONSTRAINT branch_access_events_actor_id_fkey FOREIGN KEY (actor_id) REFERENCES public.users(id);


--
-- Name: branch_access_events branch_access_events_branch_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.branch_access_events
    ADD CONSTRAINT branch_access_events_branch_id_fkey FOREIGN KEY (branch_id) REFERENCES public.branches(id);


--
-- Name: branch_access_grants branch_access_grants_branch_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.branch_access_grants
    ADD CONSTRAINT branch_access_grants_branch_id_fkey FOREIGN KEY (branch_id) REFERENCES public.branches(id);


--
-- Name: branch_access_grants branch_access_grants_department_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.branch_access_grants
    ADD CONSTRAINT branch_access_grants_department_id_fkey FOREIGN KEY (department_id) REFERENCES public.departments(id);


--
-- Name: branch_access_grants branch_access_grants_granted_by_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.branch_access_grants
    ADD CONSTRAINT branch_access_grants_granted_by_fkey FOREIGN KEY (granted_by) REFERENCES public.users(id);


--
-- Name: branch_access_grants branch_access_grants_role_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.branch_access_grants
    ADD CONSTRAINT branch_access_grants_role_id_fkey FOREIGN KEY (role_id) REFERENCES public.branch_access_roles(id);


--
-- Name: branch_access_grants branch_access_grants_user_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.branch_access_grants
    ADD CONSTRAINT branch_access_grants_user_id_fkey FOREIGN KEY (user_id) REFERENCES public.users(id);


--
-- Name: branch_access_roles branch_access_roles_branch_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.branch_access_roles
    ADD CONSTRAINT branch_access_roles_branch_id_fkey FOREIGN KEY (branch_id) REFERENCES public.branches(id);


--
-- Name: branch_managements branch_managements_branch_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.branch_managements
    ADD CONSTRAINT branch_managements_branch_id_fkey FOREIGN KEY (branch_id) REFERENCES public.branches(id);


--
-- Name: branch_managements branch_managements_granted_by_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.branch_managements
    ADD CONSTRAINT branch_managements_granted_by_fkey FOREIGN KEY (granted_by) REFERENCES public.users(id);


--
-- Name: branch_managements branch_managements_user_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.branch_managements
    ADD CONSTRAINT branch_managements_user_id_fkey FOREIGN KEY (user_id) REFERENCES public.users(id);


--
-- Name: branch_ownerships branch_ownerships_branch_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.branch_ownerships
    ADD CONSTRAINT branch_ownerships_branch_id_fkey FOREIGN KEY (branch_id) REFERENCES public.branches(id);


--
-- Name: branch_ownerships branch_ownerships_user_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.branch_ownerships
    ADD CONSTRAINT branch_ownerships_user_id_fkey FOREIGN KEY (user_id) REFERENCES public.users(id);


--
-- Name: branch_signing_certificates branch_signing_certificates_branch_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.branch_signing_certificates
    ADD CONSTRAINT branch_signing_certificates_branch_id_fkey FOREIGN KEY (branch_id) REFERENCES public.branches(id);


--
-- Name: branch_signing_certificates branch_signing_certificates_updated_by_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.branch_signing_certificates
    ADD CONSTRAINT branch_signing_certificates_updated_by_fkey FOREIGN KEY (updated_by) REFERENCES public.users(id);


--
-- Name: candidate_events candidate_events_actor_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.candidate_events
    ADD CONSTRAINT candidate_events_actor_id_fkey FOREIGN KEY (actor_id) REFERENCES public.users(id);


--
-- Name: candidate_events candidate_events_candidate_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.candidate_events
    ADD CONSTRAINT candidate_events_candidate_id_fkey FOREIGN KEY (candidate_id) REFERENCES public.candidates(id);


--
-- Name: candidates candidates_branch_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.candidates
    ADD CONSTRAINT candidates_branch_id_fkey FOREIGN KEY (branch_id) REFERENCES public.branches(id);


--
-- Name: candidates candidates_channel_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.candidates
    ADD CONSTRAINT candidates_channel_id_fkey FOREIGN KEY (channel_id) REFERENCES public.recruitment_channels(id);


--
-- Name: candidates candidates_employee_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.candidates
    ADD CONSTRAINT candidates_employee_id_fkey FOREIGN KEY (employee_id) REFERENCES public.employees(id);


--
-- Name: candidates candidates_post_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.candidates
    ADD CONSTRAINT candidates_post_id_fkey FOREIGN KEY (post_id) REFERENCES public.recruitment_posts(id);


--
-- Name: catalog_entries catalog_entries_branch_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.catalog_entries
    ADD CONSTRAINT catalog_entries_branch_id_fkey FOREIGN KEY (branch_id) REFERENCES public.branches(id);


--
-- Name: contract_events contract_events_actor_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.contract_events
    ADD CONSTRAINT contract_events_actor_id_fkey FOREIGN KEY (actor_id) REFERENCES public.users(id);


--
-- Name: contract_events contract_events_contract_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.contract_events
    ADD CONSTRAINT contract_events_contract_id_fkey FOREIGN KEY (contract_id) REFERENCES public.employment_contracts(id);


--
-- Name: contract_revisions contract_revisions_actor_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.contract_revisions
    ADD CONSTRAINT contract_revisions_actor_id_fkey FOREIGN KEY (actor_id) REFERENCES public.users(id);


--
-- Name: contract_revisions contract_revisions_contract_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.contract_revisions
    ADD CONSTRAINT contract_revisions_contract_id_fkey FOREIGN KEY (contract_id) REFERENCES public.employment_contracts(id);


--
-- Name: contract_revisions contract_revisions_template_revision_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.contract_revisions
    ADD CONSTRAINT contract_revisions_template_revision_id_fkey FOREIGN KEY (template_revision_id) REFERENCES public.contract_template_revisions(id);


--
-- Name: contract_template_revisions contract_template_revisions_actor_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.contract_template_revisions
    ADD CONSTRAINT contract_template_revisions_actor_id_fkey FOREIGN KEY (actor_id) REFERENCES public.users(id);


--
-- Name: contract_template_revisions contract_template_revisions_template_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.contract_template_revisions
    ADD CONSTRAINT contract_template_revisions_template_id_fkey FOREIGN KEY (template_id) REFERENCES public.contract_templates(id);


--
-- Name: contract_templates contract_templates_branch_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.contract_templates
    ADD CONSTRAINT contract_templates_branch_id_fkey FOREIGN KEY (branch_id) REFERENCES public.branches(id);


--
-- Name: departments departments_organization_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.departments
    ADD CONSTRAINT departments_organization_id_fkey FOREIGN KEY (organization_id) REFERENCES public.organizations(id);


--
-- Name: employee_skills employee_skills_employee_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.employee_skills
    ADD CONSTRAINT employee_skills_employee_id_fkey FOREIGN KEY (employee_id) REFERENCES public.employees(id);


--
-- Name: employee_skills employee_skills_skill_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.employee_skills
    ADD CONSTRAINT employee_skills_skill_id_fkey FOREIGN KEY (skill_id) REFERENCES public.skills(id);


--
-- Name: employees employees_branch_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.employees
    ADD CONSTRAINT employees_branch_id_fkey FOREIGN KEY (branch_id) REFERENCES public.branches(id);


--
-- Name: employees employees_user_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.employees
    ADD CONSTRAINT employees_user_id_fkey FOREIGN KEY (user_id) REFERENCES public.users(id);


--
-- Name: employment_contracts employment_contracts_branch_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.employment_contracts
    ADD CONSTRAINT employment_contracts_branch_id_fkey FOREIGN KEY (branch_id) REFERENCES public.branches(id);


--
-- Name: employment_contracts employment_contracts_employee_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.employment_contracts
    ADD CONSTRAINT employment_contracts_employee_id_fkey FOREIGN KEY (employee_id) REFERENCES public.employees(id);


--
-- Name: employment_contracts employment_contracts_parent_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.employment_contracts
    ADD CONSTRAINT employment_contracts_parent_id_fkey FOREIGN KEY (parent_id) REFERENCES public.employment_contracts(id);


--
-- Name: attendance_challenges fk_attendance_challenge_session; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.attendance_challenges
    ADD CONSTRAINT fk_attendance_challenge_session FOREIGN KEY (attendance_session_id) REFERENCES public.attendance_sessions(id);


--
-- Name: branches fk_branch_organization; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.branches
    ADD CONSTRAINT fk_branch_organization FOREIGN KEY (organization_id) REFERENCES public.organizations(id);


--
-- Name: employees fk_employee_catalog_area_id; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.employees
    ADD CONSTRAINT fk_employee_catalog_area_id FOREIGN KEY (area_id) REFERENCES public.catalog_entries(id);


--
-- Name: employees fk_employee_catalog_level_id; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.employees
    ADD CONSTRAINT fk_employee_catalog_level_id FOREIGN KEY (level_id) REFERENCES public.catalog_entries(id);


--
-- Name: employees fk_employee_catalog_position_id; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.employees
    ADD CONSTRAINT fk_employee_catalog_position_id FOREIGN KEY (position_id) REFERENCES public.catalog_entries(id);


--
-- Name: employees fk_employee_department; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.employees
    ADD CONSTRAINT fk_employee_department FOREIGN KEY (department_id) REFERENCES public.departments(id);


--
-- Name: google_flows google_flows_session_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.google_flows
    ADD CONSTRAINT google_flows_session_id_fkey FOREIGN KEY (session_id) REFERENCES public.auth_sessions(id);


--
-- Name: google_flows google_flows_user_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.google_flows
    ADD CONSTRAINT google_flows_user_id_fkey FOREIGN KEY (user_id) REFERENCES public.users(id);


--
-- Name: google_identities google_identities_user_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.google_identities
    ADD CONSTRAINT google_identities_user_id_fkey FOREIGN KEY (user_id) REFERENCES public.users(id);


--
-- Name: idempotency idempotency_user_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.idempotency
    ADD CONSTRAINT idempotency_user_id_fkey FOREIGN KEY (user_id) REFERENCES public.users(id);


--
-- Name: incident_collections incident_collections_incident_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.incident_collections
    ADD CONSTRAINT incident_collections_incident_id_fkey FOREIGN KEY (incident_id) REFERENCES public.incidents(id);


--
-- Name: incident_collections incident_collections_recorded_by_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.incident_collections
    ADD CONSTRAINT incident_collections_recorded_by_fkey FOREIGN KEY (recorded_by) REFERENCES public.users(id);


--
-- Name: incident_events incident_events_actor_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.incident_events
    ADD CONSTRAINT incident_events_actor_id_fkey FOREIGN KEY (actor_id) REFERENCES public.users(id);


--
-- Name: incident_events incident_events_incident_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.incident_events
    ADD CONSTRAINT incident_events_incident_id_fkey FOREIGN KEY (incident_id) REFERENCES public.incidents(id);


--
-- Name: incidents incidents_branch_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.incidents
    ADD CONSTRAINT incidents_branch_id_fkey FOREIGN KEY (branch_id) REFERENCES public.branches(id);


--
-- Name: incidents incidents_created_by_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.incidents
    ADD CONSTRAINT incidents_created_by_fkey FOREIGN KEY (created_by) REFERENCES public.users(id);


--
-- Name: incidents incidents_employee_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.incidents
    ADD CONSTRAINT incidents_employee_id_fkey FOREIGN KEY (employee_id) REFERENCES public.employees(id);


--
-- Name: internal_post_events internal_post_events_actor_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.internal_post_events
    ADD CONSTRAINT internal_post_events_actor_id_fkey FOREIGN KEY (actor_id) REFERENCES public.users(id);


--
-- Name: internal_post_events internal_post_events_post_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.internal_post_events
    ADD CONSTRAINT internal_post_events_post_id_fkey FOREIGN KEY (post_id) REFERENCES public.internal_posts(id);


--
-- Name: internal_posts internal_posts_branch_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.internal_posts
    ADD CONSTRAINT internal_posts_branch_id_fkey FOREIGN KEY (branch_id) REFERENCES public.branches(id);


--
-- Name: internal_publications internal_publications_actor_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.internal_publications
    ADD CONSTRAINT internal_publications_actor_id_fkey FOREIGN KEY (actor_id) REFERENCES public.users(id);


--
-- Name: internal_publications internal_publications_revision_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.internal_publications
    ADD CONSTRAINT internal_publications_revision_id_fkey FOREIGN KEY (revision_id) REFERENCES public.internal_revisions(id);


--
-- Name: internal_reads internal_reads_revision_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.internal_reads
    ADD CONSTRAINT internal_reads_revision_id_fkey FOREIGN KEY (revision_id) REFERENCES public.internal_revisions(id);


--
-- Name: internal_reads internal_reads_user_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.internal_reads
    ADD CONSTRAINT internal_reads_user_id_fkey FOREIGN KEY (user_id) REFERENCES public.users(id);


--
-- Name: internal_revisions internal_revisions_actor_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.internal_revisions
    ADD CONSTRAINT internal_revisions_actor_id_fkey FOREIGN KEY (actor_id) REFERENCES public.users(id);


--
-- Name: internal_revisions internal_revisions_post_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.internal_revisions
    ADD CONSTRAINT internal_revisions_post_id_fkey FOREIGN KEY (post_id) REFERENCES public.internal_posts(id);


--
-- Name: jobs jobs_branch_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.jobs
    ADD CONSTRAINT jobs_branch_id_fkey FOREIGN KEY (branch_id) REFERENCES public.branches(id);


--
-- Name: jobs jobs_owner_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.jobs
    ADD CONSTRAINT jobs_owner_id_fkey FOREIGN KEY (owner_id) REFERENCES public.users(id);


--
-- Name: jobs jobs_schedule_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.jobs
    ADD CONSTRAINT jobs_schedule_id_fkey FOREIGN KEY (schedule_id) REFERENCES public.schedules(id);


--
-- Name: kpi_assessments kpi_assessments_branch_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.kpi_assessments
    ADD CONSTRAINT kpi_assessments_branch_id_fkey FOREIGN KEY (branch_id) REFERENCES public.branches(id);


--
-- Name: kpi_assessments kpi_assessments_created_by_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.kpi_assessments
    ADD CONSTRAINT kpi_assessments_created_by_fkey FOREIGN KEY (created_by) REFERENCES public.users(id);


--
-- Name: kpi_assessments kpi_assessments_employee_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.kpi_assessments
    ADD CONSTRAINT kpi_assessments_employee_id_fkey FOREIGN KEY (employee_id) REFERENCES public.employees(id);


--
-- Name: kpi_events kpi_events_actor_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.kpi_events
    ADD CONSTRAINT kpi_events_actor_id_fkey FOREIGN KEY (actor_id) REFERENCES public.users(id);


--
-- Name: kpi_events kpi_events_assessment_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.kpi_events
    ADD CONSTRAINT kpi_events_assessment_id_fkey FOREIGN KEY (assessment_id) REFERENCES public.kpi_assessments(id);


--
-- Name: leave_decisions leave_decisions_actor_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.leave_decisions
    ADD CONSTRAINT leave_decisions_actor_id_fkey FOREIGN KEY (actor_id) REFERENCES public.users(id);


--
-- Name: leave_decisions leave_decisions_request_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.leave_decisions
    ADD CONSTRAINT leave_decisions_request_id_fkey FOREIGN KEY (request_id) REFERENCES public.leave_requests(id);


--
-- Name: leave_requests leave_requests_branch_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.leave_requests
    ADD CONSTRAINT leave_requests_branch_id_fkey FOREIGN KEY (branch_id) REFERENCES public.branches(id);


--
-- Name: leave_requests leave_requests_decided_by_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.leave_requests
    ADD CONSTRAINT leave_requests_decided_by_fkey FOREIGN KEY (decided_by) REFERENCES public.users(id);


--
-- Name: leave_requests leave_requests_employee_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.leave_requests
    ADD CONSTRAINT leave_requests_employee_id_fkey FOREIGN KEY (employee_id) REFERENCES public.employees(id);


--
-- Name: leave_requests leave_requests_type_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.leave_requests
    ADD CONSTRAINT leave_requests_type_id_fkey FOREIGN KEY (type_id) REFERENCES public.leave_types(id);


--
-- Name: leave_types leave_types_branch_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.leave_types
    ADD CONSTRAINT leave_types_branch_id_fkey FOREIGN KEY (branch_id) REFERENCES public.branches(id);


--
-- Name: notifications notifications_user_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.notifications
    ADD CONSTRAINT notifications_user_id_fkey FOREIGN KEY (user_id) REFERENCES public.users(id);


--
-- Name: organizations organizations_owner_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.organizations
    ADD CONSTRAINT organizations_owner_id_fkey FOREIGN KEY (owner_id) REFERENCES public.users(id);


--
-- Name: owner_activations owner_activations_branch_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.owner_activations
    ADD CONSTRAINT owner_activations_branch_id_fkey FOREIGN KEY (branch_id) REFERENCES public.branches(id);


--
-- Name: owner_activations owner_activations_issued_by_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.owner_activations
    ADD CONSTRAINT owner_activations_issued_by_fkey FOREIGN KEY (issued_by) REFERENCES public.users(id);


--
-- Name: owner_activations owner_activations_user_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.owner_activations
    ADD CONSTRAINT owner_activations_user_id_fkey FOREIGN KEY (user_id) REFERENCES public.users(id);


--
-- Name: password_recoveries password_recoveries_branch_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.password_recoveries
    ADD CONSTRAINT password_recoveries_branch_id_fkey FOREIGN KEY (branch_id) REFERENCES public.branches(id);


--
-- Name: password_recoveries password_recoveries_issued_by_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.password_recoveries
    ADD CONSTRAINT password_recoveries_issued_by_fkey FOREIGN KEY (issued_by) REFERENCES public.users(id);


--
-- Name: password_recoveries password_recoveries_user_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.password_recoveries
    ADD CONSTRAINT password_recoveries_user_id_fkey FOREIGN KEY (user_id) REFERENCES public.users(id);


--
-- Name: payroll_payments payroll_payments_payroll_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.payroll_payments
    ADD CONSTRAINT payroll_payments_payroll_id_fkey FOREIGN KEY (payroll_id) REFERENCES public.payrolls(id);


--
-- Name: payroll_payments payroll_payments_recorded_by_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.payroll_payments
    ADD CONSTRAINT payroll_payments_recorded_by_fkey FOREIGN KEY (recorded_by) REFERENCES public.users(id);


--
-- Name: payroll_policies payroll_policies_branch_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.payroll_policies
    ADD CONSTRAINT payroll_policies_branch_id_fkey FOREIGN KEY (branch_id) REFERENCES public.branches(id);


--
-- Name: payroll_policies payroll_policies_created_by_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.payroll_policies
    ADD CONSTRAINT payroll_policies_created_by_fkey FOREIGN KEY (created_by) REFERENCES public.users(id);


--
-- Name: payroll_policy_executions payroll_policy_executions_created_by_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.payroll_policy_executions
    ADD CONSTRAINT payroll_policy_executions_created_by_fkey FOREIGN KEY (created_by) REFERENCES public.users(id);


--
-- Name: payroll_policy_executions payroll_policy_executions_policy_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.payroll_policy_executions
    ADD CONSTRAINT payroll_policy_executions_policy_id_fkey FOREIGN KEY (policy_id) REFERENCES public.payroll_policies(id);


--
-- Name: payroll_voucher_events payroll_voucher_events_actor_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.payroll_voucher_events
    ADD CONSTRAINT payroll_voucher_events_actor_id_fkey FOREIGN KEY (actor_id) REFERENCES public.users(id);


--
-- Name: payroll_voucher_events payroll_voucher_events_voucher_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.payroll_voucher_events
    ADD CONSTRAINT payroll_voucher_events_voucher_id_fkey FOREIGN KEY (voucher_id) REFERENCES public.payroll_vouchers(id);


--
-- Name: payroll_vouchers payroll_vouchers_assessment_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.payroll_vouchers
    ADD CONSTRAINT payroll_vouchers_assessment_id_fkey FOREIGN KEY (assessment_id) REFERENCES public.kpi_assessments(id);


--
-- Name: payroll_vouchers payroll_vouchers_branch_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.payroll_vouchers
    ADD CONSTRAINT payroll_vouchers_branch_id_fkey FOREIGN KEY (branch_id) REFERENCES public.branches(id);


--
-- Name: payroll_vouchers payroll_vouchers_created_by_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.payroll_vouchers
    ADD CONSTRAINT payroll_vouchers_created_by_fkey FOREIGN KEY (created_by) REFERENCES public.users(id);


--
-- Name: payroll_vouchers payroll_vouchers_employee_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.payroll_vouchers
    ADD CONSTRAINT payroll_vouchers_employee_id_fkey FOREIGN KEY (employee_id) REFERENCES public.employees(id);


--
-- Name: payroll_vouchers payroll_vouchers_incident_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.payroll_vouchers
    ADD CONSTRAINT payroll_vouchers_incident_id_fkey FOREIGN KEY (incident_id) REFERENCES public.incidents(id);


--
-- Name: payrolls payrolls_approved_by_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.payrolls
    ADD CONSTRAINT payrolls_approved_by_fkey FOREIGN KEY (approved_by) REFERENCES public.users(id);


--
-- Name: payrolls payrolls_branch_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.payrolls
    ADD CONSTRAINT payrolls_branch_id_fkey FOREIGN KEY (branch_id) REFERENCES public.branches(id);


--
-- Name: payrolls payrolls_created_by_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.payrolls
    ADD CONSTRAINT payrolls_created_by_fkey FOREIGN KEY (created_by) REFERENCES public.users(id);


--
-- Name: payrolls payrolls_employee_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.payrolls
    ADD CONSTRAINT payrolls_employee_id_fkey FOREIGN KEY (employee_id) REFERENCES public.employees(id);


--
-- Name: periods periods_branch_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.periods
    ADD CONSTRAINT periods_branch_id_fkey FOREIGN KEY (branch_id) REFERENCES public.branches(id);


--
-- Name: private_files private_files_branch_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.private_files
    ADD CONSTRAINT private_files_branch_id_fkey FOREIGN KEY (branch_id) REFERENCES public.branches(id);


--
-- Name: private_files private_files_contract_revision_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.private_files
    ADD CONSTRAINT private_files_contract_revision_id_fkey FOREIGN KEY (contract_revision_id) REFERENCES public.contract_revisions(id);


--
-- Name: private_files private_files_created_by_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.private_files
    ADD CONSTRAINT private_files_created_by_fkey FOREIGN KEY (created_by) REFERENCES public.users(id);


--
-- Name: private_files private_files_employee_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.private_files
    ADD CONSTRAINT private_files_employee_id_fkey FOREIGN KEY (employee_id) REFERENCES public.employees(id);


--
-- Name: private_files private_files_task_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.private_files
    ADD CONSTRAINT private_files_task_id_fkey FOREIGN KEY (task_id) REFERENCES public.staff_tasks(id);


--
-- Name: profile_events profile_events_actor_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.profile_events
    ADD CONSTRAINT profile_events_actor_id_fkey FOREIGN KEY (actor_id) REFERENCES public.users(id);


--
-- Name: profile_events profile_events_branch_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.profile_events
    ADD CONSTRAINT profile_events_branch_id_fkey FOREIGN KEY (branch_id) REFERENCES public.branches(id);


--
-- Name: profile_events profile_events_employee_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.profile_events
    ADD CONSTRAINT profile_events_employee_id_fkey FOREIGN KEY (employee_id) REFERENCES public.employees(id);


--
-- Name: profile_requests profile_requests_branch_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.profile_requests
    ADD CONSTRAINT profile_requests_branch_id_fkey FOREIGN KEY (branch_id) REFERENCES public.branches(id);


--
-- Name: profile_requests profile_requests_decided_by_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.profile_requests
    ADD CONSTRAINT profile_requests_decided_by_fkey FOREIGN KEY (decided_by) REFERENCES public.users(id);


--
-- Name: profile_requests profile_requests_employee_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.profile_requests
    ADD CONSTRAINT profile_requests_employee_id_fkey FOREIGN KEY (employee_id) REFERENCES public.employees(id);


--
-- Name: recruitment_channels recruitment_channels_branch_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.recruitment_channels
    ADD CONSTRAINT recruitment_channels_branch_id_fkey FOREIGN KEY (branch_id) REFERENCES public.branches(id);


--
-- Name: recruitment_posts recruitment_posts_branch_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.recruitment_posts
    ADD CONSTRAINT recruitment_posts_branch_id_fkey FOREIGN KEY (branch_id) REFERENCES public.branches(id);


--
-- Name: registrations registrations_employee_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.registrations
    ADD CONSTRAINT registrations_employee_id_fkey FOREIGN KEY (employee_id) REFERENCES public.employees(id);


--
-- Name: registrations registrations_shift_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.registrations
    ADD CONSTRAINT registrations_shift_id_fkey FOREIGN KEY (shift_id) REFERENCES public.shifts(id);


--
-- Name: requirements requirements_shift_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.requirements
    ADD CONSTRAINT requirements_shift_id_fkey FOREIGN KEY (shift_id) REFERENCES public.shifts(id);


--
-- Name: schedules schedules_period_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.schedules
    ADD CONSTRAINT schedules_period_id_fkey FOREIGN KEY (period_id) REFERENCES public.periods(id);


--
-- Name: shift_templates shift_templates_branch_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.shift_templates
    ADD CONSTRAINT shift_templates_branch_id_fkey FOREIGN KEY (branch_id) REFERENCES public.branches(id);


--
-- Name: shifts shifts_period_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.shifts
    ADD CONSTRAINT shifts_period_id_fkey FOREIGN KEY (period_id) REFERENCES public.periods(id);


--
-- Name: signed_contract_pdfs signed_contract_pdfs_actor_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.signed_contract_pdfs
    ADD CONSTRAINT signed_contract_pdfs_actor_id_fkey FOREIGN KEY (actor_id) REFERENCES public.users(id);


--
-- Name: signed_contract_pdfs signed_contract_pdfs_branch_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.signed_contract_pdfs
    ADD CONSTRAINT signed_contract_pdfs_branch_id_fkey FOREIGN KEY (branch_id) REFERENCES public.branches(id);


--
-- Name: signed_contract_pdfs signed_contract_pdfs_revision_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.signed_contract_pdfs
    ADD CONSTRAINT signed_contract_pdfs_revision_id_fkey FOREIGN KEY (revision_id) REFERENCES public.contract_revisions(id);


--
-- Name: skills skills_branch_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.skills
    ADD CONSTRAINT skills_branch_id_fkey FOREIGN KEY (branch_id) REFERENCES public.branches(id);


--
-- Name: staff_task_events staff_task_events_actor_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.staff_task_events
    ADD CONSTRAINT staff_task_events_actor_id_fkey FOREIGN KEY (actor_id) REFERENCES public.users(id);


--
-- Name: staff_task_events staff_task_events_task_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.staff_task_events
    ADD CONSTRAINT staff_task_events_task_id_fkey FOREIGN KEY (task_id) REFERENCES public.staff_tasks(id);


--
-- Name: staff_tasks staff_tasks_branch_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.staff_tasks
    ADD CONSTRAINT staff_tasks_branch_id_fkey FOREIGN KEY (branch_id) REFERENCES public.branches(id);


--
-- Name: staff_tasks staff_tasks_created_by_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.staff_tasks
    ADD CONSTRAINT staff_tasks_created_by_fkey FOREIGN KEY (created_by) REFERENCES public.users(id);


--
-- Name: staff_tasks staff_tasks_employee_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.staff_tasks
    ADD CONSTRAINT staff_tasks_employee_id_fkey FOREIGN KEY (employee_id) REFERENCES public.employees(id);


--
-- Name: swaps swaps_branch_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.swaps
    ADD CONSTRAINT swaps_branch_id_fkey FOREIGN KEY (branch_id) REFERENCES public.branches(id);


--
-- Name: swaps swaps_recipient_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.swaps
    ADD CONSTRAINT swaps_recipient_id_fkey FOREIGN KEY (recipient_id) REFERENCES public.employees(id);


--
-- Name: swaps swaps_requester_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.swaps
    ADD CONSTRAINT swaps_requester_id_fkey FOREIGN KEY (requester_id) REFERENCES public.employees(id);


--
-- Name: swaps swaps_source_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.swaps
    ADD CONSTRAINT swaps_source_id_fkey FOREIGN KEY (source_id) REFERENCES public.assignments(id);


--
-- Name: swaps swaps_target_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.swaps
    ADD CONSTRAINT swaps_target_id_fkey FOREIGN KEY (target_id) REFERENCES public.assignments(id);


--
-- Name: task_occurrences task_occurrences_rule_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.task_occurrences
    ADD CONSTRAINT task_occurrences_rule_id_fkey FOREIGN KEY (rule_id) REFERENCES public.task_rules(id);


--
-- Name: task_occurrences task_occurrences_task_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.task_occurrences
    ADD CONSTRAINT task_occurrences_task_id_fkey FOREIGN KEY (task_id) REFERENCES public.staff_tasks(id);


--
-- Name: task_rules task_rules_branch_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.task_rules
    ADD CONSTRAINT task_rules_branch_id_fkey FOREIGN KEY (branch_id) REFERENCES public.branches(id);


--
-- Name: task_rules task_rules_created_by_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.task_rules
    ADD CONSTRAINT task_rules_created_by_fkey FOREIGN KEY (created_by) REFERENCES public.users(id);


--
-- Name: task_rules task_rules_employee_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.task_rules
    ADD CONSTRAINT task_rules_employee_id_fkey FOREIGN KEY (employee_id) REFERENCES public.employees(id);


--
-- Name: users users_branch_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.users
    ADD CONSTRAINT users_branch_id_fkey FOREIGN KEY (branch_id) REFERENCES public.branches(id);


--
-- Name: wage_rates wage_rates_branch_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.wage_rates
    ADD CONSTRAINT wage_rates_branch_id_fkey FOREIGN KEY (branch_id) REFERENCES public.branches(id);


--
-- Name: wage_rates wage_rates_created_by_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.wage_rates
    ADD CONSTRAINT wage_rates_created_by_fkey FOREIGN KEY (created_by) REFERENCES public.users(id);


--
-- Name: wage_rates wage_rates_employee_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.wage_rates
    ADD CONSTRAINT wage_rates_employee_id_fkey FOREIGN KEY (employee_id) REFERENCES public.employees(id);


--
-- Name: work_corrections work_corrections_branch_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.work_corrections
    ADD CONSTRAINT work_corrections_branch_id_fkey FOREIGN KEY (branch_id) REFERENCES public.branches(id);


--
-- Name: work_corrections work_corrections_employee_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.work_corrections
    ADD CONSTRAINT work_corrections_employee_id_fkey FOREIGN KEY (employee_id) REFERENCES public.employees(id);


--
-- Name: work_decisions work_decisions_actor_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.work_decisions
    ADD CONSTRAINT work_decisions_actor_id_fkey FOREIGN KEY (actor_id) REFERENCES public.users(id);


--
-- Name: work_decisions work_decisions_correction_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.work_decisions
    ADD CONSTRAINT work_decisions_correction_id_fkey FOREIGN KEY (correction_id) REFERENCES public.work_corrections(id);


--
-- PostgreSQL database dump complete
--



-- The schema snapshot corresponds exactly to migration0034.
INSERT INTO public.alembic_version(version_num) VALUES ('0034');
-- Existing cluster role khub_app is retained when deleting only the database.
GRANT USAGE ON SCHEMA public TO khub_app;
GRANT SELECT,INSERT,UPDATE,DELETE ON ALL TABLES IN SCHEMA public TO khub_app;
GRANT USAGE,SELECT ON ALL SEQUENCES IN SCHEMA public TO khub_app;
REVOKE INSERT,UPDATE,DELETE ON public.alembic_version FROM khub_app;
REVOKE CREATE ON SCHEMA public FROM PUBLIC;
COMMIT;
