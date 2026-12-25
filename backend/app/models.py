from datetime import datetime, timezone
from uuid import uuid4
from sqlalchemy import (
    select,
    func,
    String,
    Integer,
    BigInteger,
    LargeBinary,
    Boolean,
    DateTime,
    ForeignKey,
    UniqueConstraint,
    CheckConstraint,
    Text,
    Index,
    text,
)
from sqlalchemy.dialects.postgresql import JSONB
from sqlalchemy.orm import Mapped, mapped_column, column_property
from .db import Base


class KnowledgeAnswer(Base):
    __tablename__ = "knowledge_answers"
    key: Mapped[str] = mapped_column(String(64), primary_key=True)
    payload: Mapped[str] = mapped_column(Text)
    intent_key: Mapped[str | None] = mapped_column(String(64), unique=True)
    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), server_default=text("now()")
    )


class PrivateFile(Base):
    __tablename__ = "private_files"
    id: Mapped[str] = mapped_column(
        String(36), primary_key=True, default=lambda: str(uuid4())
    )
    branch_id: Mapped[str] = mapped_column(ForeignKey("branches.id"), index=True)
    employee_id: Mapped[str] = mapped_column(ForeignKey("employees.id"))
    task_id: Mapped[str | None] = mapped_column(
        ForeignKey("staff_tasks.id"), index=True
    )
    contract_revision_id: Mapped[str | None] = mapped_column(
        ForeignKey("contract_revisions.id"), index=True
    )
    created_by: Mapped[str] = mapped_column(ForeignKey("users.id"))
    name: Mapped[str] = mapped_column(String(160))
    mime: Mapped[str] = mapped_column(String(80))
    size: Mapped[int] = mapped_column(Integer)
    sha256: Mapped[str] = mapped_column(String(64))
    data: Mapped[bytes | None] = mapped_column(LargeBinary, deferred=True)
    version: Mapped[int] = mapped_column(Integer, default=1)
    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), default=lambda: datetime.now(timezone.utc)
    )
    expires_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), index=True)
    deleted_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True))
    __table_args__ = (
        CheckConstraint("(task_id IS NOT NULL) <> (contract_revision_id IS NOT NULL)"),
        CheckConstraint("size > 0 AND size <= 700000 AND version >= 1"),
        CheckConstraint("(data IS NULL) = (deleted_at IS NOT NULL)"),
    )


class BranchSigningCertificate(Base):
    __tablename__ = "branch_signing_certificates"
    branch_id: Mapped[str] = mapped_column(ForeignKey("branches.id"), primary_key=True)
    encrypted_bundle: Mapped[bytes | None] = mapped_column(LargeBinary, deferred=True)
    fingerprint: Mapped[str] = mapped_column(String(64))
    subject: Mapped[str] = mapped_column(String(500))
    not_after: Mapped[datetime] = mapped_column(DateTime(timezone=True))
    version: Mapped[int] = mapped_column(Integer, default=1)
    updated_by: Mapped[str] = mapped_column(ForeignKey("users.id"))


class SignedContractPdf(Base):
    __tablename__ = "signed_contract_pdfs"
    revision_id: Mapped[str] = mapped_column(
        ForeignKey("contract_revisions.id"), primary_key=True
    )
    branch_id: Mapped[str] = mapped_column(ForeignKey("branches.id"), index=True)
    actor_id: Mapped[str] = mapped_column(ForeignKey("users.id"))
    certificate_fingerprint: Mapped[str] = mapped_column(String(64))
    sha256: Mapped[str] = mapped_column(String(64))
    data: Mapped[bytes] = mapped_column(LargeBinary, deferred=True)
    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), default=lambda: datetime.now(timezone.utc)
    )


class GoogleIdentity(Base):
    __tablename__ = "google_identities"
    subject: Mapped[str] = mapped_column(String(255), primary_key=True)
    user_id: Mapped[str] = mapped_column(ForeignKey("users.id"), unique=True)
    email: Mapped[str] = mapped_column(String(254))
    linked_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), default=lambda: datetime.now(timezone.utc)
    )


class GoogleFlow(Base):
    __tablename__ = "google_flows"
    state_hash: Mapped[str] = mapped_column(String(64), primary_key=True)
    cookie_hash: Mapped[str] = mapped_column(String(64))
    nonce_hash: Mapped[str] = mapped_column(String(64))
    encrypted_verifier: Mapped[bytes] = mapped_column(LargeBinary)
    purpose: Mapped[str] = mapped_column(String(12))
    stage: Mapped[str] = mapped_column(String(12), default="started")
    subject_verified: Mapped[str | None] = mapped_column(String(255))
    user_id: Mapped[str | None] = mapped_column(ForeignKey("users.id"))
    session_id: Mapped[str | None] = mapped_column(ForeignKey("auth_sessions.id"))
    expires_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), index=True)


def uid():
    return str(uuid4())


def now():
    return datetime.now(timezone.utc)


class Identity:
    id: Mapped[str] = mapped_column(String(36), primary_key=True, default=uid)


class ContractTemplate(Identity, Base):
    __tablename__ = "contract_templates"
    branch_id: Mapped[str] = mapped_column(ForeignKey("branches.id"), index=True)
    kind: Mapped[str] = mapped_column(String(20))
    active: Mapped[bool] = mapped_column(Boolean, default=True)
    version: Mapped[int] = mapped_column(Integer, default=1)
    __table_args__ = (CheckConstraint("kind in ('main','addendum')"),)


class ContractTemplateRevision(Identity, Base):
    __tablename__ = "contract_template_revisions"
    template_id: Mapped[str] = mapped_column(
        ForeignKey("contract_templates.id"), index=True
    )
    revision: Mapped[int] = mapped_column(Integer)
    title: Mapped[str] = mapped_column(String(120))
    body: Mapped[str] = mapped_column(Text)
    actor_id: Mapped[str] = mapped_column(ForeignKey("users.id"))
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=now)
    __table_args__ = (UniqueConstraint("template_id", "revision"),)


class EmploymentContract(Identity, Base):
    __tablename__ = "employment_contracts"
    branch_id: Mapped[str] = mapped_column(ForeignKey("branches.id"), index=True)
    employee_id: Mapped[str] = mapped_column(ForeignKey("employees.id"), index=True)
    code: Mapped[str | None] = mapped_column(String(80))
    kind: Mapped[str] = mapped_column(String(20))
    parent_id: Mapped[str | None] = mapped_column(ForeignKey("employment_contracts.id"))
    latest_revision: Mapped[int] = mapped_column(Integer, default=1)
    active_revision: Mapped[int | None] = mapped_column(Integer)
    ended: Mapped[bool] = mapped_column(Boolean, default=False)
    version: Mapped[int] = mapped_column(Integer, default=1)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=now)
    __table_args__ = (
        UniqueConstraint("branch_id", "code", name="uq_contract_branch_code"),
        CheckConstraint("kind in ('main','addendum')"),
        CheckConstraint("(kind = 'addendum') = (parent_id IS NOT NULL)"),
    )


class ContractRevision(Identity, Base):
    __tablename__ = "contract_revisions"
    contract_id: Mapped[str] = mapped_column(
        ForeignKey("employment_contracts.id"), index=True
    )
    revision: Mapped[int] = mapped_column(Integer)
    template_revision_id: Mapped[str | None] = mapped_column(
        ForeignKey("contract_template_revisions.id")
    )
    title: Mapped[str] = mapped_column(String(120))
    body: Mapped[str] = mapped_column(Text)
    details: Mapped[dict] = mapped_column(
        JSONB, default=dict, server_default=text("'{}'::jsonb")
    )
    start_at: Mapped[datetime] = mapped_column(DateTime(timezone=True))
    end_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True))
    actor_id: Mapped[str] = mapped_column(ForeignKey("users.id"))
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=now)
    __table_args__ = (
        UniqueConstraint("contract_id", "revision"),
        CheckConstraint("end_at IS NULL OR end_at > start_at"),
    )


class ContractImportTemplate(Base):
    __tablename__ = "contract_import_templates"
    branch_id: Mapped[str] = mapped_column(ForeignKey("branches.id"), primary_key=True)
    data: Mapped[bytes] = mapped_column(LargeBinary, deferred=True)
    sha256: Mapped[str] = mapped_column(String(64))


class ContractEvent(Identity, Base):
    __tablename__ = "contract_events"
    contract_id: Mapped[str] = mapped_column(
        ForeignKey("employment_contracts.id"), index=True
    )
    revision: Mapped[int] = mapped_column(Integer)
    actor_id: Mapped[str] = mapped_column(ForeignKey("users.id"))
    action: Mapped[str] = mapped_column(String(20))
    reason: Mapped[str] = mapped_column(String(500))
    version: Mapped[int] = mapped_column(Integer)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=now)
    __table_args__ = (UniqueConstraint("contract_id", "version"),)


class RecruitmentChannel(Identity, Base):
    __tablename__ = "recruitment_channels"
    branch_id: Mapped[str] = mapped_column(ForeignKey("branches.id"), index=True)
    name: Mapped[str] = mapped_column(String(80))
    active: Mapped[bool] = mapped_column(Boolean, default=True)
    version: Mapped[int] = mapped_column(Integer, default=1)
    __table_args__ = (UniqueConstraint("branch_id", "name"),)


class RecruitmentPost(Identity, Base):
    __tablename__ = "recruitment_posts"
    branch_id: Mapped[str] = mapped_column(ForeignKey("branches.id"), index=True)
    title: Mapped[str] = mapped_column(String(120))
    position: Mapped[str] = mapped_column(String(80))
    description: Mapped[str] = mapped_column(Text, default="")
    slots: Mapped[int] = mapped_column(Integer, default=1)
    status: Mapped[str] = mapped_column(String(20), default="draft")
    version: Mapped[int] = mapped_column(Integer, default=1)
    deleted: Mapped[bool] = mapped_column(
        Boolean, default=False, server_default="false"
    )
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=now)
    __table_args__ = (
        CheckConstraint("slots >= 1 AND slots <= 1000"),
        CheckConstraint("status in ('draft','open','closed')"),
    )


class Candidate(Identity, Base):
    __tablename__ = "candidates"
    branch_id: Mapped[str] = mapped_column(ForeignKey("branches.id"), index=True)
    post_id: Mapped[str] = mapped_column(ForeignKey("recruitment_posts.id"), index=True)
    channel_id: Mapped[str | None] = mapped_column(
        ForeignKey("recruitment_channels.id")
    )
    name: Mapped[str] = mapped_column(String(120))
    email: Mapped[str | None] = mapped_column(String(254))
    notes: Mapped[str] = mapped_column(Text, default="")
    status: Mapped[str] = mapped_column(String(20), default="applied")
    employee_id: Mapped[str | None] = mapped_column(
        ForeignKey("employees.id"), unique=True
    )
    version: Mapped[int] = mapped_column(Integer, default=1)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=now)
    __table_args__ = (
        UniqueConstraint("post_id", "email"),
        CheckConstraint(
            "status in ('applied','interview','offered','hired','rejected')"
        ),
        CheckConstraint("(status = 'hired') = (employee_id IS NOT NULL)"),
    )


class CandidateEvent(Identity, Base):
    __tablename__ = "candidate_events"
    candidate_id: Mapped[str] = mapped_column(ForeignKey("candidates.id"), index=True)
    actor_id: Mapped[str] = mapped_column(ForeignKey("users.id"))
    action: Mapped[str] = mapped_column(String(20))
    reason: Mapped[str] = mapped_column(String(500))
    version: Mapped[int] = mapped_column(Integer)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=now)
    __table_args__ = (UniqueConstraint("candidate_id", "version"),)


class Branch(Identity, Base):
    __table_args__ = (
        CheckConstraint("deleted_at IS NULL OR NOT active", name="ck_branch_deleted_inactive"),
    )
    referral_code: Mapped[str | None] = mapped_column(String(12),unique=True)
    __tablename__ = "branches"
    name: Mapped[str] = mapped_column(String(120))
    address: Mapped[str] = mapped_column(String(240), default="")
    province: Mapped[str] = mapped_column(String(80), default="", server_default="")
    ward: Mapped[str] = mapped_column(String(80), default="", server_default="")
    address_detail: Mapped[str] = mapped_column(
        String(160), default="", server_default=""
    )
    onboarding_pending: Mapped[bool] = mapped_column(
        Boolean, default=False, server_default="false"
    )
    wifi_ssid: Mapped[str] = mapped_column(String(32), default="", server_default="")
    clock_display_hash: Mapped[str | None] = mapped_column(String(64))
    clock_display_until: Mapped[datetime | None] = mapped_column(DateTime(timezone=True))
    deleted_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True))
    wifi_bssid: Mapped[str] = mapped_column(String(17), default="", server_default="")
    active: Mapped[bool] = mapped_column(Boolean, default=True)
    revision: Mapped[int] = mapped_column(Integer, default=1)
    rest_minutes: Mapped[int] = mapped_column(Integer, default=480)
    daily_minutes: Mapped[int] = mapped_column(Integer, default=480)
    demo: Mapped[bool] = mapped_column(Boolean, default=False)
    organization_id: Mapped[str | None] = mapped_column(
        ForeignKey("organizations.id", use_alter=True, name="fk_branch_organization"),
        index=True,
    )


class User(Identity, Base):
    __tablename__ = "users"
    account_id: Mapped[str | None] = mapped_column(ForeignKey("users.id"))
    previous_role: Mapped[str | None] = mapped_column(String(20))
    admin_version: Mapped[int] = mapped_column(Integer, default=1, server_default="1")
    branch_id: Mapped[str] = mapped_column(ForeignKey("branches.id"), index=True)
    login: Mapped[str] = mapped_column(String(120), unique=True)
    password_hash: Mapped[str] = mapped_column(Text)
    role: Mapped[str] = mapped_column(String(20))
    name: Mapped[str] = mapped_column(String(120))
    active: Mapped[bool] = mapped_column(Boolean, default=True)
    mfa_secret: Mapped[str | None] = mapped_column(Text)
    mfa_pending: Mapped[str | None] = mapped_column(Text)
    mfa_pending_until: Mapped[datetime | None] = mapped_column(DateTime(timezone=True))
    mfa_counter: Mapped[int] = mapped_column(Integer, default=-1)
    mfa_recovery_hashes: Mapped[list] = mapped_column(JSONB, default=list)
    __table_args__ = (
        CheckConstraint("role in ('owner','admin','employee')"),
        UniqueConstraint("account_id", "branch_id", name="uq_workplace_profile"),
        CheckConstraint("account_id IS NULL OR (account_id <> id AND role <> 'admin')", name="ck_workplace_profile"),
    )


class BranchOwnership(Base):
    __tablename__ = "branch_ownerships"
    branch_id: Mapped[str] = mapped_column(ForeignKey("branches.id"), primary_key=True)
    user_id: Mapped[str] = mapped_column(ForeignKey("users.id"), index=True)


class Organization(Identity, Base):
    __tablename__ = "organizations"
    owner_id: Mapped[str] = mapped_column(ForeignKey("users.id"), unique=True)
    name: Mapped[str] = mapped_column(String(120))
    active: Mapped[bool] = mapped_column(Boolean, default=True)
    version: Mapped[int] = mapped_column(Integer, default=1)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=now)


class OwnerActivation(Identity, Base):
    __tablename__ = "owner_activations"
    user_id: Mapped[str] = mapped_column(ForeignKey("users.id"), index=True)
    branch_id: Mapped[str] = mapped_column(ForeignKey("branches.id"))
    issued_by: Mapped[str] = mapped_column(ForeignKey("users.id"))
    token_hash: Mapped[str] = mapped_column(String(64), unique=True)
    expires_at: Mapped[datetime] = mapped_column(DateTime(timezone=True))
    consumed_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True))


class BranchManagement(Base):
    __tablename__ = "branch_managements"
    branch_id: Mapped[str] = mapped_column(ForeignKey("branches.id"), primary_key=True)
    user_id: Mapped[str] = mapped_column(
        ForeignKey("users.id"), primary_key=True, index=True
    )
    granted_by: Mapped[str] = mapped_column(ForeignKey("users.id"))
    active: Mapped[bool] = mapped_column(Boolean, default=True)
    version: Mapped[int] = mapped_column(Integer, default=1)
    updated_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=now)


class BranchAccessRole(Identity, Base):
    __tablename__ = "branch_access_roles"
    branch_id: Mapped[str] = mapped_column(ForeignKey("branches.id"), index=True)
    name: Mapped[str] = mapped_column(String(80))
    description: Mapped[str] = mapped_column(String(1000), default="")
    permissions: Mapped[list] = mapped_column(JSONB)
    active: Mapped[bool] = mapped_column(Boolean, default=True)
    version: Mapped[int] = mapped_column(Integer, default=1)
    __table_args__ = (
        UniqueConstraint("branch_id", "name"),
        UniqueConstraint("id", "branch_id"),
    )


class BranchAccessGrant(Identity, Base):
    __tablename__ = "branch_access_grants"
    branch_id: Mapped[str] = mapped_column(ForeignKey("branches.id"), index=True)
    role_id: Mapped[str] = mapped_column(
        ForeignKey("branch_access_roles.id"), index=True
    )
    user_id: Mapped[str] = mapped_column(ForeignKey("users.id"), index=True)
    department_id: Mapped[str | None] = mapped_column(ForeignKey("departments.id"))
    active: Mapped[bool] = mapped_column(Boolean, default=True)
    version: Mapped[int] = mapped_column(Integer, default=1)
    granted_by: Mapped[str] = mapped_column(ForeignKey("users.id"))
    updated_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=now)
    __table_args__ = (
        UniqueConstraint("branch_id", "role_id", "user_id", "department_id"),
        Index(
            "uq_access_grant_branch_scope",
            "branch_id",
            "role_id",
            "user_id",
            unique=True,
            postgresql_where=text("department_id IS NULL"),
        ),
    )


class BranchAccessEvent(Identity, Base):
    __tablename__ = "branch_access_events"
    branch_id: Mapped[str] = mapped_column(ForeignKey("branches.id"), index=True)
    entity_kind: Mapped[str] = mapped_column(String(16))
    entity_id: Mapped[str] = mapped_column(String(36), index=True)
    version: Mapped[int] = mapped_column(Integer)
    actor_id: Mapped[str] = mapped_column(ForeignKey("users.id"))
    reason: Mapped[str] = mapped_column(String(500))
    snapshot: Mapped[dict] = mapped_column(JSONB)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=now)
    __table_args__ = (
        UniqueConstraint("entity_kind", "entity_id", "version"),
        CheckConstraint("entity_kind in ('role','grant')"),
    )


class AuthSession(Identity, Base):
    __tablename__ = "auth_sessions"
    user_agent: Mapped[str | None] = mapped_column(String(500))
    created_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True))
    user_id: Mapped[str] = mapped_column(ForeignKey("users.id"), index=True)
    refresh_hash: Mapped[str] = mapped_column(String(64), unique=True)
    expires_at: Mapped[datetime] = mapped_column(DateTime(timezone=True))
    revoked: Mapped[bool] = mapped_column(Boolean, default=False)
    mfa_verified: Mapped[bool] = mapped_column(Boolean, default=False)


class PasswordRecovery(Identity, Base):
    __tablename__ = "password_recoveries"
    user_id: Mapped[str] = mapped_column(ForeignKey("users.id"), index=True)
    branch_id: Mapped[str] = mapped_column(ForeignKey("branches.id"))
    issued_by: Mapped[str] = mapped_column(ForeignKey("users.id"))
    token_hash: Mapped[str] = mapped_column(String(64), unique=True)
    expires_at: Mapped[datetime] = mapped_column(DateTime(timezone=True))
    consumed_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True))
    reason: Mapped[str] = mapped_column(String(200), default="")


class Employee(Identity, Base):
    __tablename__ = "employees"
    profile_data: Mapped[dict] = mapped_column(
        JSONB, default=dict, server_default=text("'{}'::jsonb")
    )
    branch_id: Mapped[str] = mapped_column(ForeignKey("branches.id"), index=True)
    user_id: Mapped[str | None] = mapped_column(ForeignKey("users.id"), unique=True)
    code: Mapped[str] = mapped_column(String(40))
    name: Mapped[str] = mapped_column(String(120))
    position: Mapped[str] = mapped_column(String(80), default="Nhân viên")
    position_id: Mapped[str | None] = mapped_column(ForeignKey("catalog_entries.id"))
    level_id: Mapped[str | None] = mapped_column(ForeignKey("catalog_entries.id"))
    area_id: Mapped[str | None] = mapped_column(ForeignKey("catalog_entries.id"))
    active: Mapped[bool] = mapped_column(Boolean, default=True)
    weekly_minutes: Mapped[int] = mapped_column(Integer, default=2400)
    target_minutes: Mapped[int] = mapped_column(Integer, default=1920)
    version: Mapped[int] = mapped_column(Integer, default=1)
    department_id: Mapped[str | None] = mapped_column(ForeignKey("departments.id"))
    employment_status: Mapped[str] = mapped_column(String(20), default="unspecified")
    __table_args__ = (
        UniqueConstraint("branch_id", "code"),
        CheckConstraint(
            "employment_status in ('unspecified','probation','permanent','part_time')",
            name="ck_employee_employment_status",
        ),
        CheckConstraint(
            "weekly_minutes > 0 AND target_minutes > 0 AND target_minutes <= weekly_minutes"
        ),
    )


class Department(Identity, Base):
    __tablename__ = "departments"
    organization_id: Mapped[str] = mapped_column(
        ForeignKey("organizations.id"), index=True
    )
    name: Mapped[str] = mapped_column(String(80))
    description: Mapped[str] = mapped_column(Text, default="", server_default="")
    active: Mapped[bool] = mapped_column(Boolean, default=True)
    version: Mapped[int] = mapped_column(Integer, default=1)
    __table_args__ = (UniqueConstraint("organization_id", "name"),)


class CatalogEntry(Identity, Base):
    __tablename__ = "catalog_entries"
    branch_id: Mapped[str] = mapped_column(ForeignKey("branches.id"), index=True)
    kind: Mapped[str] = mapped_column(String(16))
    name: Mapped[str] = mapped_column(String(80))
    description: Mapped[str] = mapped_column(String(1000), default="")
    active: Mapped[bool] = mapped_column(Boolean, default=True)
    version: Mapped[int] = mapped_column(Integer, default=1)
    access_role_id: Mapped[str | None] = mapped_column(ForeignKey("branch_access_roles.id"), unique=True)
    web_access: Mapped[bool] = mapped_column(Boolean, default=False, server_default="false")
    __table_args__ = (
        UniqueConstraint("branch_id", "kind", "name"),
        CheckConstraint("kind in ('position','level','area')"),
    )


class ProfileEvent(Identity, Base):
    __tablename__ = "profile_events"
    branch_id: Mapped[str] = mapped_column(ForeignKey("branches.id"), index=True)
    employee_id: Mapped[str] = mapped_column(ForeignKey("employees.id"), index=True)
    actor_id: Mapped[str] = mapped_column(ForeignKey("users.id"))
    before: Mapped[dict] = mapped_column(JSONB)
    after: Mapped[dict] = mapped_column(JSONB)
    reason: Mapped[str] = mapped_column(Text)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=now)


class ProfileRequest(Identity, Base):
    __tablename__ = "profile_requests"
    branch_id: Mapped[str] = mapped_column(ForeignKey("branches.id"), index=True)
    employee_id: Mapped[str] = mapped_column(ForeignKey("employees.id"))
    name: Mapped[str] = mapped_column(String(120))
    employee_version: Mapped[int] = mapped_column(Integer)
    basic_changes: Mapped[dict | None] = mapped_column(JSONB, nullable=True)
    reason: Mapped[str] = mapped_column(String(500))
    status: Mapped[str] = mapped_column(String(20), default="pending")
    version: Mapped[int] = mapped_column(Integer, default=1)
    decision_reason: Mapped[str] = mapped_column(Text, default="")
    decided_by: Mapped[str | None] = mapped_column(ForeignKey("users.id"))
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=now)


class AccountInvitation(Identity, Base):
    __tablename__ = "account_invitations"
    recipient: Mapped[str | None] = mapped_column(String(120))
    branch_id: Mapped[str] = mapped_column(ForeignKey("branches.id"), index=True)
    employee_id: Mapped[str] = mapped_column(ForeignKey("employees.id"), index=True)
    issued_by: Mapped[str] = mapped_column(ForeignKey("users.id"))
    token_hash: Mapped[str] = mapped_column(String(64), unique=True)
    expires_at: Mapped[datetime] = mapped_column(DateTime(timezone=True))
    consumed_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True))
    revoked: Mapped[bool] = mapped_column(Boolean, default=False)


class EmployeeEmail(Identity, Base):
    __tablename__ = "employee_emails"
    branch_id: Mapped[str] = mapped_column(ForeignKey("branches.id"), index=True)
    employee_id: Mapped[str] = mapped_column(ForeignKey("employees.id"), index=True)
    invitation_id: Mapped[str] = mapped_column(
        ForeignKey("account_invitations.id"), unique=True
    )
    recipient: Mapped[str] = mapped_column(String(120))
    payload: Mapped[str | None] = mapped_column(Text)
    status: Mapped[str] = mapped_column(String(16), default="queued", index=True)
    attempts: Mapped[int] = mapped_column(Integer, default=0)
    next_attempt_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), default=now
    )
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=now)
    sent_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True))
    error_code: Mapped[str] = mapped_column(String(40), default="")


class LeaveType(Identity, Base):
    __tablename__ = "leave_types"
    branch_id: Mapped[str] = mapped_column(ForeignKey("branches.id"), index=True)
    name: Mapped[str] = mapped_column(String(80))
    paid: Mapped[bool] = mapped_column(Boolean, default=False)
    annual_minutes: Mapped[int | None] = mapped_column(Integer)
    active: Mapped[bool] = mapped_column(Boolean, default=True)
    version: Mapped[int] = mapped_column(Integer, default=1)
    __table_args__ = (
        UniqueConstraint("branch_id", "name"),
        CheckConstraint("annual_minutes IS NULL OR annual_minutes >= 0"),
    )


class LeaveRequest(Identity, Base):
    __tablename__ = "leave_requests"
    branch_id: Mapped[str] = mapped_column(ForeignKey("branches.id"), index=True)
    employee_id: Mapped[str] = mapped_column(ForeignKey("employees.id"), index=True)
    type_id: Mapped[str] = mapped_column(ForeignKey("leave_types.id"))
    start_at: Mapped[datetime] = mapped_column(DateTime(timezone=True))
    end_at: Mapped[datetime] = mapped_column(DateTime(timezone=True))
    minutes: Mapped[int] = mapped_column(Integer)
    year: Mapped[int] = mapped_column(Integer)
    paid: Mapped[bool] = mapped_column(Boolean)
    reason: Mapped[str] = mapped_column(String(500))
    status: Mapped[str] = mapped_column(String(20), default="pending")
    version: Mapped[int] = mapped_column(Integer, default=1)
    decided_by: Mapped[str | None] = mapped_column(ForeignKey("users.id"))
    decision_reason: Mapped[str] = mapped_column(Text, default="")
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=now)
    __table_args__ = (
        CheckConstraint("end_at > start_at AND minutes > 0"),
        CheckConstraint("status in ('pending','approved','rejected','cancelled')"),
    )


class LeaveDecision(Identity, Base):
    __tablename__ = "leave_decisions"
    request_id: Mapped[str] = mapped_column(ForeignKey("leave_requests.id"), index=True)
    actor_id: Mapped[str] = mapped_column(ForeignKey("users.id"))
    action: Mapped[str] = mapped_column(String(20))
    reason: Mapped[str] = mapped_column(Text)
    version: Mapped[int] = mapped_column(Integer)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=now)
    __table_args__ = (UniqueConstraint("request_id", "version"),)


class Skill(Identity, Base):
    __tablename__ = "skills"
    branch_id: Mapped[str] = mapped_column(ForeignKey("branches.id"))
    name: Mapped[str] = mapped_column(String(80))
    __table_args__ = (UniqueConstraint("branch_id", "name"),)


class EmployeeSkill(Base):
    __tablename__ = "employee_skills"
    employee_id: Mapped[str] = mapped_column(
        ForeignKey("employees.id"), primary_key=True
    )
    skill_id: Mapped[str] = mapped_column(ForeignKey("skills.id"), primary_key=True)
    level: Mapped[int] = mapped_column(Integer, default=1)
    __table_args__ = (CheckConstraint("level between 1 and 5"),)


class Period(Identity, Base):
    __tablename__ = "periods"
    branch_id: Mapped[str] = mapped_column(ForeignKey("branches.id"), index=True)
    start_at: Mapped[datetime] = mapped_column(DateTime(timezone=True))
    end_at: Mapped[datetime] = mapped_column(DateTime(timezone=True))
    deadline: Mapped[datetime] = mapped_column(DateTime(timezone=True))
    registration_open: Mapped[bool] = mapped_column(Boolean, default=True)
    __table_args__ = (
        UniqueConstraint("branch_id", "start_at"),
        CheckConstraint("end_at > start_at"),
    )


class RegistrationPolicy(Base):
    __tablename__ = "registration_policies"
    branch_id: Mapped[str] = mapped_column(ForeignKey("branches.id"), primary_key=True)
    settings: Mapped[dict] = mapped_column(JSONB)
    version: Mapped[int] = mapped_column(Integer, default=1)


class RegistrationReview(Base):
    __tablename__ = "registration_reviews"
    period_id: Mapped[str] = mapped_column(ForeignKey("periods.id"), primary_key=True)
    actor_id: Mapped[str | None] = mapped_column(ForeignKey("users.id"))
    warnings: Mapped[list] = mapped_column(JSONB, default=list)
    snapshot: Mapped[list] = mapped_column(JSONB)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=now)


class RegistrationRound(Base):
    __tablename__ = "registration_rounds"
    period_id: Mapped[str] = mapped_column(
        ForeignKey("registration_reviews.period_id"), primary_key=True
    )
    number: Mapped[int] = mapped_column(Integer, primary_key=True)
    opened_by: Mapped[str] = mapped_column(ForeignKey("users.id"))
    opened_at: Mapped[datetime] = mapped_column(DateTime(timezone=True))
    deadline: Mapped[datetime] = mapped_column(DateTime(timezone=True))
    actor_id: Mapped[str | None] = mapped_column(ForeignKey("users.id"))
    closed_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True))
    warnings: Mapped[list] = mapped_column(JSONB, default=list)
    snapshot: Mapped[list | None] = mapped_column(JSONB(none_as_null=True))


class Availability(Identity, Base):
    __tablename__ = "availability"
    employee_id: Mapped[str] = mapped_column(ForeignKey("employees.id"), index=True)
    period_id: Mapped[str] = mapped_column(ForeignKey("periods.id"), index=True)
    start_at: Mapped[datetime] = mapped_column(DateTime(timezone=True))
    end_at: Mapped[datetime] = mapped_column(DateTime(timezone=True))
    __table_args__ = (CheckConstraint("end_at > start_at"),)


class Shift(Identity, Base):
    __tablename__ = "shifts"
    settings: Mapped[dict] = mapped_column(
        JSONB, default=dict, server_default=text("'{}'::jsonb")
    )
    is_extra: Mapped[bool] = mapped_column(
        Boolean, default=False, server_default=text("false")
    )
    period_id: Mapped[str] = mapped_column(ForeignKey("periods.id"), index=True)
    label: Mapped[str] = mapped_column(String(80))
    start_at: Mapped[datetime] = mapped_column(DateTime(timezone=True))
    end_at: Mapped[datetime] = mapped_column(DateTime(timezone=True))
    version: Mapped[int] = mapped_column(Integer, default=1)
    __table_args__ = (CheckConstraint("end_at > start_at"),)


class Requirement(Identity, Base):
    __tablename__ = "requirements"
    position_id: Mapped[str | None] = mapped_column(ForeignKey("catalog_entries.id"), index=True)
    shift_id: Mapped[str] = mapped_column(ForeignKey("shifts.id"), index=True)
    label: Mapped[str] = mapped_column(String(80))
    headcount: Mapped[int] = mapped_column(Integer)
    skills: Mapped[dict] = mapped_column(JSONB, default=dict)
    __table_args__ = (CheckConstraint("headcount between 1 and 50"),)


class ShiftRequest(Identity, Base):
    __tablename__ = "shift_requests"
    branch_id: Mapped[str] = mapped_column(ForeignKey("branches.id"))
    employee_id: Mapped[str] = mapped_column(ForeignKey("employees.id"))
    requirement_id: Mapped[str | None] = mapped_column(String(36))
    label: Mapped[str] = mapped_column(String(170))
    start_at: Mapped[datetime] = mapped_column(DateTime(timezone=True))
    end_at: Mapped[datetime] = mapped_column(DateTime(timezone=True))
    note: Mapped[str] = mapped_column(String(300))
    status: Mapped[str] = mapped_column(String(16), default="pending")
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=now)
    __table_args__ = (
        Index("ix_shift_request_branch_time", "branch_id", "start_at"),
        CheckConstraint("end_at > start_at"),
        CheckConstraint("status IN ('pending','approved','rejected')"),
    )


class Registration(Base):
    __tablename__ = "registrations"
    employee_id: Mapped[str] = mapped_column(
        ForeignKey("employees.id"), primary_key=True
    )
    shift_id: Mapped[str] = mapped_column(ForeignKey("shifts.id"), primary_key=True)


class Schedule(Identity, Base):
    __tablename__ = "schedules"
    period_id: Mapped[str] = mapped_column(ForeignKey("periods.id"), index=True)
    revision: Mapped[int] = mapped_column(Integer)
    version: Mapped[int] = mapped_column(Integer, default=1)
    input_revision: Mapped[int] = mapped_column(Integer)
    state: Mapped[str] = mapped_column(String(20), default="draft")
    publication_snapshot: Mapped[dict | None] = mapped_column(JSONB)
    staffing_overrides: Mapped[dict] = mapped_column(
        JSONB, default=dict, server_default=text("'{}'::jsonb")
    )
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=now)
    __table_args__ = (
        UniqueConstraint("period_id", "revision"),
        CheckConstraint("state in ('draft','published','superseded')"),
    )


class Assignment(Identity, Base):
    __tablename__ = "assignments"
    schedule_id: Mapped[str] = mapped_column(ForeignKey("schedules.id"), index=True)
    employee_id: Mapped[str] = mapped_column(ForeignKey("employees.id"), index=True)
    shift_id: Mapped[str] = mapped_column(ForeignKey("shifts.id"))
    requirement_id: Mapped[str] = mapped_column(ForeignKey("requirements.id"))
    locked: Mapped[bool] = mapped_column(Boolean, default=False)
    __table_args__ = (UniqueConstraint("schedule_id", "employee_id", "shift_id"),)


class ActiveAssignment(Identity, Base):
    __tablename__ = "active_assignments"
    assignment_id: Mapped[str] = mapped_column(
        ForeignKey("assignments.id"), unique=True
    )
    employee_id: Mapped[str] = mapped_column(ForeignKey("employees.id"), index=True)
    period_id: Mapped[str] = mapped_column(ForeignKey("periods.id"), index=True)
    branch_id: Mapped[str] = mapped_column(ForeignKey("branches.id"), index=True)
    start_at: Mapped[datetime] = mapped_column(DateTime(timezone=True))
    end_at: Mapped[datetime] = mapped_column(DateTime(timezone=True))
    __table_args__ = (CheckConstraint("end_at > start_at"),)


class Swap(Identity, Base):
    __tablename__ = "swaps"
    branch_id: Mapped[str] = mapped_column(ForeignKey("branches.id"), index=True)
    requester_id: Mapped[str] = mapped_column(ForeignKey("employees.id"))
    recipient_id: Mapped[str] = mapped_column(ForeignKey("employees.id"))
    source_id: Mapped[str] = mapped_column(ForeignKey("assignments.id"))
    target_id: Mapped[str] = mapped_column(ForeignKey("assignments.id"))
    status: Mapped[str] = mapped_column(String(30), default="awaiting_recipient")
    reason: Mapped[str] = mapped_column(String(500))
    version: Mapped[int] = mapped_column(Integer, default=1)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=now)


class Job(Identity, Base):
    __tablename__ = "jobs"
    branch_id: Mapped[str] = mapped_column(ForeignKey("branches.id"), index=True)
    schedule_id: Mapped[str] = mapped_column(ForeignKey("schedules.id"))
    owner_id: Mapped[str] = mapped_column(ForeignKey("users.id"))
    input_revision: Mapped[int] = mapped_column(Integer)
    schedule_version: Mapped[int] = mapped_column(Integer)
    status: Mapped[str] = mapped_column(String(20), default="queued")
    snapshot: Mapped[dict] = mapped_column(JSONB)
    result: Mapped[dict | None] = mapped_column(JSONB)
    lease_until: Mapped[datetime | None] = mapped_column(DateTime(timezone=True))
    attempts: Mapped[int] = mapped_column(Integer, default=0)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=now)


class Notification(Identity, Base):
    __tablename__ = "notifications"
    source_message_id: Mapped[str | None] = mapped_column(
        ForeignKey("staff_messages.id"), index=True
    )
    user_id: Mapped[str] = mapped_column(ForeignKey("users.id"), index=True)
    message: Mapped[str] = mapped_column(String(300))
    read: Mapped[bool] = mapped_column(Boolean, default=False)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=now)
    event_key: Mapped[str | None] = mapped_column(String(200), unique=True)


class PushDevice(Identity, Base):
    __tablename__ = "push_devices"
    user_id: Mapped[str] = mapped_column(ForeignKey("users.id"), index=True)
    session_id: Mapped[str] = mapped_column(ForeignKey("auth_sessions.id"))
    platform: Mapped[str] = mapped_column(String(10))
    token_hash: Mapped[str] = mapped_column(String(64), unique=True)
    token_cipher: Mapped[str] = mapped_column(Text)
    active: Mapped[bool] = mapped_column(Boolean, default=True)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=now)
    __table_args__ = (CheckConstraint("platform in ('android','ios')"),)


class PushDelivery(Identity, Base):
    __tablename__ = "push_deliveries"
    notification_id: Mapped[str] = mapped_column(ForeignKey("notifications.id"))
    device_id: Mapped[str] = mapped_column(ForeignKey("push_devices.id"))
    attempts: Mapped[int] = mapped_column(Integer, default=0)
    status: Mapped[str] = mapped_column(String(20), default="queued")
    next_attempt_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), default=now
    )
    error_code: Mapped[str] = mapped_column(String(40), default="")
    __table_args__ = (UniqueConstraint("notification_id", "device_id"),)


class Referral(Base):
    __tablename__ = "referrals"
    customer_id: Mapped[str] = mapped_column(ForeignKey("users.id"),primary_key=True)
    branch_id: Mapped[str] = mapped_column(ForeignKey("branches.id"),index=True)
    owner_id: Mapped[str] = mapped_column(ForeignKey("users.id"))
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True),default=now)
    earned_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True))
    applied_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True))
    __table_args__ = (CheckConstraint("customer_id <> owner_id"),)


class SubscriptionOrder(Identity, Base):
    cancelled_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True))
    __tablename__ = "subscription_orders"
    branch_id: Mapped[str] = mapped_column(ForeignKey("branches.id"), index=True)
    created_by: Mapped[str] = mapped_column(ForeignKey("users.id"))
    idempotency_key: Mapped[str] = mapped_column(String(100))
    plan_code: Mapped[str] = mapped_column(String(10))
    plan_name: Mapped[str] = mapped_column(String(30))
    months: Mapped[int] = mapped_column(Integer)
    amount_vnd: Mapped[int] = mapped_column(BigInteger)
    method: Mapped[str] = mapped_column(String(30))
    environment: Mapped[str] = mapped_column(String(12))
    merchant_id: Mapped[str] = mapped_column(String(120))
    status: Mapped[str] = mapped_column(String(20))
    provider_transaction_id: Mapped[str | None] = mapped_column(String(120))
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=now)
    expires_at: Mapped[datetime] = mapped_column(DateTime(timezone=True))
    paid_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True))
    service_expires_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True))
    __table_args__ = (
        UniqueConstraint("branch_id", "idempotency_key"),
        UniqueConstraint("environment", "provider_transaction_id"),
        CheckConstraint("amount_vnd > 0 AND months IN (1,3,6,12)"),
        CheckConstraint("status IN ('pending','paid','review_required')"),
        CheckConstraint("environment IN ('sandbox','production')"),
        CheckConstraint("method IN ('BANK_TRANSFER','CARD')"),
    )


class BranchSubscription(Base):
    __tablename__ = "branch_subscriptions"
    branch_id: Mapped[str] = mapped_column(ForeignKey("branches.id"), primary_key=True)
    environment: Mapped[str] = mapped_column(String(12), primary_key=True)
    plan_code: Mapped[str] = mapped_column(String(10))
    expires_at: Mapped[datetime] = mapped_column(DateTime(timezone=True))
    __table_args__ = (CheckConstraint("environment IN ('sandbox','production')"),)


class PayrollAccess(Base):
    __tablename__ = "payroll_access"
    branch_id: Mapped[str] = mapped_column(ForeignKey("branches.id"), primary_key=True)
    plan_name: Mapped[str] = mapped_column(String(80))
    expires_at: Mapped[datetime] = mapped_column(DateTime(timezone=True))


class PayrollDelivery(Identity, Base):
    __tablename__ = "payroll_deliveries"
    payroll_id: Mapped[str] = mapped_column(ForeignKey("payrolls.id"), index=True)
    notification_id: Mapped[str] = mapped_column(
        ForeignKey("notifications.id"), unique=True
    )
    deadline: Mapped[datetime] = mapped_column(DateTime(timezone=True))
    reminder_minutes: Mapped[int] = mapped_column(Integer, default=0)
    note: Mapped[str] = mapped_column(String(500), default="")
    cancel_reason: Mapped[str] = mapped_column(
        String(500), default="", server_default=""
    )
    status: Mapped[str] = mapped_column(String(20), default="sent")
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=now)
    confirmed_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True))
    reminded_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True))
    __table_args__ = (
        CheckConstraint("status in ('sent','confirmed','cancelled')"),
        CheckConstraint("reminder_minutes >= 0 AND reminder_minutes <= 10080"),
        Index(
            "uq_payroll_delivery_active",
            "payroll_id",
            unique=True,
            postgresql_where=text("status <> 'cancelled'"),
        ),
    )


class PayrollPaymentReversal(Identity, Base):
    __tablename__ = "payroll_payment_reversals"
    payment_id: Mapped[str] = mapped_column(
        ForeignKey("payroll_payments.id"), unique=True
    )
    reason: Mapped[str] = mapped_column(String(500))
    recorded_by: Mapped[str] = mapped_column(ForeignKey("users.id"))
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=now)


class Audit(Identity, Base):
    __tablename__ = "audit"
    branch_id: Mapped[str] = mapped_column(ForeignKey("branches.id"), index=True)
    actor_id: Mapped[str] = mapped_column(ForeignKey("users.id"))
    action: Mapped[str] = mapped_column(String(80))
    resource_id: Mapped[str] = mapped_column(String(36))
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=now)


class SupportFeedback(Identity, Base):
    __tablename__ = "support_feedback"
    branch_id: Mapped[str] = mapped_column(ForeignKey("branches.id"))
    user_id: Mapped[str] = mapped_column(ForeignKey("users.id"))
    client_key: Mapped[str] = mapped_column(String(80))
    kind: Mapped[str] = mapped_column(String(16))
    description: Mapped[str] = mapped_column(Text)
    image: Mapped[bytes | None] = mapped_column(LargeBinary, deferred=True)
    image_hash: Mapped[str | None] = mapped_column(String(64))
    support_code: Mapped[str | None] = mapped_column(String(10))
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=now)
    __table_args__ = (UniqueConstraint("branch_id", "user_id", "client_key"),)


class Idempotency(Base):
    __tablename__ = "idempotency"
    user_id: Mapped[str] = mapped_column(ForeignKey("users.id"), primary_key=True)
    key: Mapped[str] = mapped_column(String(100), primary_key=True)
    path: Mapped[str] = mapped_column(String(160))
    body_hash: Mapped[str] = mapped_column(String(64))
    response: Mapped[dict] = mapped_column(JSONB)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=now)


class AIUsage(Identity, Base):
    __tablename__ = "ai_usage"
    branch_id: Mapped[str] = mapped_column(ForeignKey("branches.id"))
    mode: Mapped[str] = mapped_column(String(20))
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=now)


class ShiftTemplate(Identity, Base):
    __tablename__ = "shift_templates"
    settings: Mapped[dict] = mapped_column(JSONB, default=dict, server_default=text("'{}'::jsonb"))
    branch_id: Mapped[str] = mapped_column(ForeignKey("branches.id"), index=True)
    name: Mapped[str] = mapped_column(String(80))
    start_minute: Mapped[int] = mapped_column(Integer)
    end_minute: Mapped[int] = mapped_column(Integer)
    requirements: Mapped[list] = mapped_column(JSONB)
    version: Mapped[int] = mapped_column(Integer, default=1)
    __table_args__ = (
        UniqueConstraint("branch_id", "name"),
        CheckConstraint(
            "start_minute >= 0 AND start_minute < 1440 AND end_minute >= 0 AND end_minute < 1440"
        ),
    )


class BranchGreeting(Base):
    __tablename__ = "branch_greetings"
    branch_id: Mapped[str] = mapped_column(ForeignKey("branches.id"), primary_key=True)
    message: Mapped[str] = mapped_column(String(80))
    version: Mapped[int] = mapped_column(Integer, default=1)
    __table_args__ = (CheckConstraint("char_length(message) BETWEEN 1 AND 80"),)


class InternalPost(Identity, Base):
    __tablename__ = "internal_posts"
    branch_id: Mapped[str] = mapped_column(ForeignKey("branches.id"), index=True)
    kind: Mapped[str] = mapped_column(String(20))
    latest_revision: Mapped[int] = mapped_column(Integer, default=1)
    active_revision: Mapped[int | None] = mapped_column(Integer)
    archived: Mapped[bool] = mapped_column(Boolean, default=False)
    version: Mapped[int] = mapped_column(Integer, default=1)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=now)
    __table_args__ = (CheckConstraint("kind in ('bulletin','announcement','message','policy')"),)


class InternalRevision(Identity, Base):
    __tablename__ = "internal_revisions"
    post_id: Mapped[str] = mapped_column(ForeignKey("internal_posts.id"), index=True)
    revision: Mapped[int] = mapped_column(Integer)
    title: Mapped[str] = mapped_column(String(120))
    body: Mapped[str] = mapped_column(Text)
    actor_id: Mapped[str] = mapped_column(ForeignKey("users.id"))
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=now)
    __table_args__ = (UniqueConstraint("post_id", "revision"),)


class InternalPublication(Identity, Base):
    __tablename__ = "internal_publications"
    revision_id: Mapped[str] = mapped_column(
        ForeignKey("internal_revisions.id"), unique=True
    )
    actor_id: Mapped[str] = mapped_column(ForeignKey("users.id"))
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=now)


class InternalPostEvent(Identity, Base):
    __tablename__ = "internal_post_events"
    post_id: Mapped[str] = mapped_column(ForeignKey("internal_posts.id"), index=True)
    revision: Mapped[int] = mapped_column(Integer)
    version: Mapped[int] = mapped_column(Integer)
    actor_id: Mapped[str] = mapped_column(ForeignKey("users.id"))
    action: Mapped[str] = mapped_column(String(20))
    reason: Mapped[str] = mapped_column(String(500))
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=now)
    __table_args__ = (UniqueConstraint("post_id", "version"),)


class InternalRead(Identity, Base):
    __tablename__ = "internal_reads"
    revision_id: Mapped[str] = mapped_column(
        ForeignKey("internal_revisions.id"), index=True
    )
    user_id: Mapped[str] = mapped_column(ForeignKey("users.id"))
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=now)
    __table_args__ = (UniqueConstraint("revision_id", "user_id"),)


class TaskRule(Identity, Base):
    __tablename__ = "task_rules"
    min_photos: Mapped[int] = mapped_column(Integer, default=1, server_default="1")
    camera_only: Mapped[bool] = mapped_column(Boolean, default=False, server_default=text("false"))
    options: Mapped[dict] = mapped_column(JSONB, default=dict, server_default=text("'{}'::jsonb"))
    require_photo: Mapped[bool] = mapped_column(
        Boolean, default=False, server_default=text("false")
    )
    branch_id: Mapped[str] = mapped_column(ForeignKey("branches.id"), index=True)
    employee_id: Mapped[str] = mapped_column(ForeignKey("employees.id"))
    created_by: Mapped[str] = mapped_column(ForeignKey("users.id"))
    title: Mapped[str] = mapped_column(String(120))
    description: Mapped[str] = mapped_column(String(2000), default="")
    checklist: Mapped[list] = mapped_column(JSONB)
    weekdays: Mapped[list] = mapped_column(JSONB)
    run_time: Mapped[str] = mapped_column(String(5))
    due_minutes: Mapped[int] = mapped_column(Integer)
    next_run_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), index=True)
    active: Mapped[bool] = mapped_column(Boolean, default=True)
    version: Mapped[int] = mapped_column(Integer, default=1)
    last_result: Mapped[str] = mapped_column(String(240), default="")
    __table_args__ = (CheckConstraint("due_minutes >= 1 AND due_minutes <= 1440"),)


class TaskOccurrence(Identity, Base):
    __tablename__ = "task_occurrences"
    rule_id: Mapped[str] = mapped_column(ForeignKey("task_rules.id"), index=True)
    run_at: Mapped[datetime] = mapped_column(DateTime(timezone=True))
    task_id: Mapped[str | None] = mapped_column(
        ForeignKey("staff_tasks.id"), unique=True
    )
    status: Mapped[str] = mapped_column(String(20))
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=now)
    __table_args__ = (
        UniqueConstraint("rule_id", "run_at"),
        CheckConstraint("status in ('created','skipped')"),
        CheckConstraint("(status = 'created') = (task_id IS NOT NULL)"),
    )


class StaffTask(Identity, Base):
    __tablename__ = "staff_tasks"
    min_photos: Mapped[int] = mapped_column(Integer, default=1, server_default="1")
    camera_only: Mapped[bool] = mapped_column(Boolean, default=False, server_default=text("false"))
    allow_late: Mapped[bool] = mapped_column(Boolean, default=True, server_default=text("true"))
    remind_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True), index=True)
    branch_id: Mapped[str] = mapped_column(ForeignKey("branches.id"), index=True)
    employee_id: Mapped[str] = mapped_column(ForeignKey("employees.id"), index=True)
    created_by: Mapped[str] = mapped_column(ForeignKey("users.id"))
    title: Mapped[str] = mapped_column(String(120))
    description: Mapped[str] = mapped_column(String(2000), default="")
    due_at: Mapped[datetime] = mapped_column(DateTime(timezone=True))
    priority: Mapped[str] = mapped_column(
        String(10), default="medium", server_default="medium"
    )
    require_photo: Mapped[bool] = mapped_column(
        Boolean, default=False, server_default=text("false")
    )
    notify_completion: Mapped[bool] = mapped_column(
        Boolean, default=True, server_default=text("true")
    )
    checklist: Mapped[list] = mapped_column(JSONB)
    status: Mapped[str] = mapped_column(String(20), default="assigned")
    version: Mapped[int] = mapped_column(Integer, default=1)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=now)
    __table_args__ = (
        CheckConstraint("status in ('assigned','submitted','completed','cancelled')"),
        CheckConstraint("priority in ('low','medium','high')", name="ck_task_priority"),
    )


class StaffTaskEvent(Identity, Base):
    __tablename__ = "staff_task_events"
    task_id: Mapped[str] = mapped_column(ForeignKey("staff_tasks.id"), index=True)
    actor_id: Mapped[str] = mapped_column(ForeignKey("users.id"))
    action: Mapped[str] = mapped_column(String(20))
    reason: Mapped[str] = mapped_column(Text)
    version: Mapped[int] = mapped_column(Integer)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=now)
    __table_args__ = (UniqueConstraint("task_id", "version"),)


class WorkCorrection(Identity, Base):
    __tablename__ = "work_corrections"
    branch_id: Mapped[str] = mapped_column(ForeignKey("branches.id"), index=True)
    employee_id: Mapped[str] = mapped_column(ForeignKey("employees.id"), index=True)
    start_at: Mapped[datetime] = mapped_column(DateTime(timezone=True))
    end_at: Mapped[datetime] = mapped_column(DateTime(timezone=True))
    break_start: Mapped[datetime | None] = mapped_column(DateTime(timezone=True))
    break_end: Mapped[datetime | None] = mapped_column(DateTime(timezone=True))
    reason: Mapped[str] = mapped_column(String(1000))
    details: Mapped[dict] = mapped_column(
        JSONB, default=dict, server_default=text("'{}'::jsonb")
    )
    status: Mapped[str] = mapped_column(String(20), default="pending")
    version: Mapped[int] = mapped_column(Integer, default=1)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=now)
    __table_args__ = (
        CheckConstraint("status in ('pending','approved','rejected','cancelled')"),
        CheckConstraint(
            "end_at > start_at AND end_at <= start_at + interval '24 hours'"
        ),
        CheckConstraint(
            "(break_start IS NULL AND break_end IS NULL) OR (break_start IS NOT NULL AND break_end IS NOT NULL AND break_start >= start_at AND break_end <= end_at AND break_end > break_start AND break_end - break_start < end_at - start_at)"
        ),
    )


class WorkDecision(Identity, Base):
    __tablename__ = "work_decisions"
    correction_id: Mapped[str] = mapped_column(
        ForeignKey("work_corrections.id"), index=True
    )
    actor_id: Mapped[str] = mapped_column(ForeignKey("users.id"))
    action: Mapped[str] = mapped_column(String(20))
    reason: Mapped[str] = mapped_column(Text)
    version: Mapped[int] = mapped_column(Integer)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=now)
    __table_args__ = (UniqueConstraint("correction_id", "version"),)


class ApprovedWork(Identity, Base):
    __tablename__ = "approved_work"
    replaced_by: Mapped[str | None] = mapped_column(ForeignKey("work_corrections.id"), unique=True)
    branch_id: Mapped[str] = mapped_column(ForeignKey("branches.id"), index=True)
    employee_id: Mapped[str] = mapped_column(ForeignKey("employees.id"), index=True)
    correction_id: Mapped[str] = mapped_column(
        ForeignKey("work_corrections.id"), unique=True
    )
    overtime: Mapped[dict | None] = mapped_column(
        JSONB(none_as_null=True), nullable=True
    )
    start_at: Mapped[datetime] = mapped_column(DateTime(timezone=True))
    end_at: Mapped[datetime] = mapped_column(DateTime(timezone=True))
    break_start: Mapped[datetime | None] = mapped_column(DateTime(timezone=True))
    break_end: Mapped[datetime | None] = mapped_column(DateTime(timezone=True))
    approved_by: Mapped[str] = mapped_column(ForeignKey("users.id"))
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=now)
    __table_args__ = (
        CheckConstraint("end_at > start_at"),
        CheckConstraint(
            "(break_start IS NULL AND break_end IS NULL) OR (break_start IS NOT NULL AND break_end IS NOT NULL AND break_start >= start_at AND break_end <= end_at AND break_end > break_start AND break_end - break_start < end_at - start_at)"
        ),
    )


class WageRate(Identity, Base):
    __tablename__ = "wage_rates"
    branch_id: Mapped[str] = mapped_column(ForeignKey("branches.id"), index=True)
    employee_id: Mapped[str] = mapped_column(ForeignKey("employees.id"), index=True)
    effective_day: Mapped[str] = mapped_column(String(10))
    hourly_vnd: Mapped[int | None] = mapped_column(Integer)
    monthly_vnd: Mapped[int | None] = mapped_column(BigInteger)
    created_by: Mapped[str] = mapped_column(ForeignKey("users.id"))
    reason: Mapped[str] = mapped_column(String(500))
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=now)
    retired_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True))
    retired_by: Mapped[str | None] = mapped_column(ForeignKey("users.id"))
    retirement_reason: Mapped[str | None] = mapped_column(String(500))
    __table_args__ = (
        Index(
            "uq_current_wage_day",
            "employee_id",
            "effective_day",
            unique=True,
            postgresql_where=text("retired_at IS NULL"),
        ),
        CheckConstraint("hourly_vnd > 0 AND hourly_vnd <= 100000000"),
        CheckConstraint(
            "(hourly_vnd IS NOT NULL AND monthly_vnd IS NULL) OR (hourly_vnd IS NULL AND monthly_vnd BETWEEN 1 AND 1000000000000)"
        ),
    )


class PayrollPolicy(Identity, Base):
    __tablename__ = "payroll_policies"
    branch_id: Mapped[str] = mapped_column(ForeignKey("branches.id"), index=True)
    kind: Mapped[str] = mapped_column(String(24))
    version: Mapped[int] = mapped_column(Integer)
    effective_day: Mapped[str] = mapped_column(String(10))
    active: Mapped[bool] = mapped_column(Boolean)
    config: Mapped[dict] = mapped_column(JSONB)
    reference: Mapped[str] = mapped_column(String(120))
    reason: Mapped[str] = mapped_column(String(1000))
    created_by: Mapped[str] = mapped_column(ForeignKey("users.id"))
    idempotency_key: Mapped[str] = mapped_column(String(80))
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=now)
    __table_args__ = (
        UniqueConstraint("branch_id", "kind", "version"),
        UniqueConstraint("branch_id", "idempotency_key"),
        CheckConstraint("version > 0"),
    )


class PayrollPolicyExecution(Identity, Base):
    __tablename__ = "payroll_policy_executions"
    policy_id: Mapped[str] = mapped_column(
        ForeignKey("payroll_policies.id"), index=True
    )
    month: Mapped[str] = mapped_column(String(7))
    fingerprint: Mapped[str] = mapped_column(String(64))
    results: Mapped[list] = mapped_column(JSONB)
    created_by: Mapped[str] = mapped_column(ForeignKey("users.id"))
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=now)
    __table_args__ = (UniqueConstraint("policy_id", "month"),)


class KpiAssessment(Identity, Base):
    __tablename__ = "kpi_assessments"
    branch_id: Mapped[str] = mapped_column(ForeignKey("branches.id"), index=True)
    employee_id: Mapped[str] = mapped_column(ForeignKey("employees.id"), index=True)
    month: Mapped[str] = mapped_column(String(7))
    reference: Mapped[str] = mapped_column(String(120))
    criteria: Mapped[list] = mapped_column(JSONB)
    score_bps: Mapped[int] = mapped_column(Integer)
    note: Mapped[str] = mapped_column(String(3000), default="")
    status: Mapped[str] = mapped_column(String(20), default="draft")
    version: Mapped[int] = mapped_column(Integer, default=1)
    idempotency_key: Mapped[str] = mapped_column(String(80))
    created_by: Mapped[str] = mapped_column(ForeignKey("users.id"))
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=now)
    __table_args__ = (
        UniqueConstraint("branch_id", "reference"),
        UniqueConstraint("branch_id", "idempotency_key"),
        CheckConstraint("status in ('draft','approved','void')"),
        CheckConstraint("score_bps >= 0 AND score_bps <= 10000"),
        Index(
            "uq_kpi_current_month",
            "employee_id",
            "month",
            unique=True,
            postgresql_where=text("status <> 'void'"),
        ),
    )


class KpiEvent(Identity, Base):
    __tablename__ = "kpi_events"
    assessment_id: Mapped[str] = mapped_column(
        ForeignKey("kpi_assessments.id"), index=True
    )
    actor_id: Mapped[str] = mapped_column(ForeignKey("users.id"))
    action: Mapped[str] = mapped_column(String(20))
    reason: Mapped[str] = mapped_column(String(500))
    version: Mapped[int] = mapped_column(Integer)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=now)
    __table_args__ = (UniqueConstraint("assessment_id", "version"),)


class PayrollVoucher(Identity, Base):
    __tablename__ = "payroll_vouchers"
    branch_id: Mapped[str] = mapped_column(ForeignKey("branches.id"), index=True)
    employee_id: Mapped[str] = mapped_column(ForeignKey("employees.id"), index=True)
    month: Mapped[str] = mapped_column(String(7))
    kind: Mapped[str] = mapped_column(String(20))
    amount_vnd: Mapped[int] = mapped_column(BigInteger)
    employer_vnd: Mapped[int] = mapped_column(BigInteger, default=0)
    reference: Mapped[str] = mapped_column(String(120))
    reason: Mapped[str] = mapped_column(String(1000))
    details: Mapped[dict] = mapped_column(JSONB)
    incident_id: Mapped[str | None] = mapped_column(
        ForeignKey("incidents.id"), index=True
    )
    assessment_id: Mapped[str | None] = mapped_column(ForeignKey("kpi_assessments.id"))
    status: Mapped[str] = mapped_column(String(24), default="draft")
    version: Mapped[int] = mapped_column(Integer, default=1)
    idempotency_key: Mapped[str] = mapped_column(String(80))
    created_by: Mapped[str] = mapped_column(ForeignKey("users.id"))
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=now)
    __table_args__ = (
        UniqueConstraint("branch_id", "reference"),
        UniqueConstraint("branch_id", "idempotency_key"),
        CheckConstraint("kind in ('credit','performance','debit','insurance')"),
        CheckConstraint(
            "status in ('draft','pending_employee','acknowledged','approved','rejected','void')"
        ),
        CheckConstraint(
            "amount_vnd >= 0 AND amount_vnd <= 1000000000000 AND employer_vnd >= 0 AND employer_vnd <= 1000000000000"
        ),
        CheckConstraint("kind = 'insurance' OR amount_vnd > 0"),
        CheckConstraint("(kind = 'debit') = (incident_id IS NOT NULL)"),
        CheckConstraint("(kind = 'performance') = (assessment_id IS NOT NULL)"),
        Index(
            "uq_insurance_approved_month",
            "employee_id",
            "month",
            unique=True,
            postgresql_where=text("kind = 'insurance' AND status = 'approved'"),
        ),
        Index(
            "uq_performance_assessment",
            "assessment_id",
            unique=True,
            postgresql_where=text(
                "kind = 'performance' AND status NOT IN ('void','rejected')"
            ),
        ),
    )


class PayrollVoucherEvent(Identity, Base):
    __tablename__ = "payroll_voucher_events"
    voucher_id: Mapped[str] = mapped_column(
        ForeignKey("payroll_vouchers.id"), index=True
    )
    actor_id: Mapped[str] = mapped_column(ForeignKey("users.id"))
    action: Mapped[str] = mapped_column(String(20))
    reason: Mapped[str] = mapped_column(String(500))
    checks: Mapped[dict] = mapped_column(JSONB, default=dict)
    version: Mapped[int] = mapped_column(Integer)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=now)
    __table_args__ = (UniqueConstraint("voucher_id", "version"),)


class Payroll(Identity, Base):
    __tablename__ = "payrolls"
    branch_id: Mapped[str] = mapped_column(ForeignKey("branches.id"), index=True)
    employee_id: Mapped[str] = mapped_column(ForeignKey("employees.id"), index=True)
    month: Mapped[str] = mapped_column(String(7))
    status: Mapped[str] = mapped_column(String(20), default="draft")
    version: Mapped[int] = mapped_column(Integer, default=1)
    snapshot: Mapped[dict] = mapped_column(JSONB)
    total_vnd: Mapped[int] = mapped_column(BigInteger)
    created_by: Mapped[str] = mapped_column(ForeignKey("users.id"))
    approved_by: Mapped[str | None] = mapped_column(ForeignKey("users.id"))
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=now)
    approved_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True))
    __table_args__ = (
        UniqueConstraint("employee_id", "month"),
        CheckConstraint("status in ('draft','approved')"),
        CheckConstraint("total_vnd >= 0"),
    )


class PaidAdjustment(Identity, Base):
    __tablename__ = "paid_adjustments"
    payroll_id: Mapped[str] = mapped_column(ForeignKey("payrolls.id"))
    sequence: Mapped[int] = mapped_column(Integer)
    target_month: Mapped[str] = mapped_column(String(7))
    details: Mapped[dict] = mapped_column(JSONB)
    approved_by: Mapped[str] = mapped_column(ForeignKey("users.id"))
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=now)
    __table_args__ = (UniqueConstraint("payroll_id", "sequence"),)


# Keep the approved snapshot immutable. Old fully-paid corrections only affect a later cycle.
Payroll.payable_vnd = column_property(
    func.coalesce(
        select(PaidAdjustment.details["payable_vnd"].astext.cast(BigInteger))
        .where(PaidAdjustment.payroll_id == Payroll.id)
        .order_by(PaidAdjustment.sequence.desc())
        .limit(1)
        .correlate(Payroll)
        .scalar_subquery(),
        Payroll.total_vnd,
    )
)


class PayrollRevision(Identity, Base):
    __tablename__ = "payroll_revisions"
    payroll_id: Mapped[str] = mapped_column(ForeignKey("payrolls.id"))
    version: Mapped[int] = mapped_column(Integer)
    snapshot: Mapped[dict] = mapped_column(JSONB)
    total_vnd: Mapped[int] = mapped_column(BigInteger)
    approved_by: Mapped[str | None] = mapped_column(ForeignKey("users.id"))
    approved_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True))
    reopened_by: Mapped[str] = mapped_column(ForeignKey("users.id"))
    reason: Mapped[str] = mapped_column(String(500))
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=now)
    __table_args__ = (UniqueConstraint("payroll_id", "version"),)


class Incident(Identity, Base):
    __tablename__ = "incidents"
    branch_id: Mapped[str] = mapped_column(ForeignKey("branches.id"), index=True)
    employee_id: Mapped[str] = mapped_column(ForeignKey("employees.id"), index=True)
    created_by: Mapped[str] = mapped_column(ForeignKey("users.id"))
    title: Mapped[str] = mapped_column(String(160))
    description: Mapped[str] = mapped_column(Text)
    occurred_at: Mapped[datetime] = mapped_column(DateTime(timezone=True))
    estimated_vnd: Mapped[int] = mapped_column(BigInteger)
    verified_vnd: Mapped[int] = mapped_column(BigInteger, default=0)
    agreed_vnd: Mapped[int] = mapped_column(BigInteger, default=0)
    status: Mapped[str] = mapped_column(String(32), default="reported")
    version: Mapped[int] = mapped_column(Integer, default=1)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=now)
    __table_args__ = (
        CheckConstraint(
            "estimated_vnd >= 0 AND verified_vnd >= 0 AND agreed_vnd >= 0 AND agreed_vnd <= verified_vnd"
        ),
        CheckConstraint(
            "status in ('reported','awaiting_response','responded','proposed','resolved','no_liability','disputed')"
        ),
    )


class IncidentEvent(Identity, Base):
    __tablename__ = "incident_events"
    incident_id: Mapped[str] = mapped_column(ForeignKey("incidents.id"), index=True)
    actor_id: Mapped[str] = mapped_column(ForeignKey("users.id"))
    action: Mapped[str] = mapped_column(String(32))
    reason: Mapped[str] = mapped_column(Text)
    version: Mapped[int] = mapped_column(Integer)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=now)
    __table_args__ = (UniqueConstraint("incident_id", "version"),)


class IncidentCollection(Identity, Base):
    __tablename__ = "incident_collections"
    incident_id: Mapped[str] = mapped_column(ForeignKey("incidents.id"), index=True)
    recorded_by: Mapped[str] = mapped_column(ForeignKey("users.id"))
    amount_vnd: Mapped[int] = mapped_column(BigInteger)
    reference: Mapped[str] = mapped_column(String(120))
    idempotency_key: Mapped[str] = mapped_column(String(80))
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=now)
    __table_args__ = (
        CheckConstraint("amount_vnd > 0"),
        UniqueConstraint("incident_id", "reference"),
        UniqueConstraint("incident_id", "idempotency_key"),
    )


class PayrollPayment(Identity, Base):
    __tablename__ = "payroll_payments"
    payroll_id: Mapped[str] = mapped_column(ForeignKey("payrolls.id"), index=True)
    amount_vnd: Mapped[int] = mapped_column(BigInteger)
    method: Mapped[str] = mapped_column(String(20))
    reference: Mapped[str] = mapped_column(String(120))
    reason: Mapped[str] = mapped_column(String(500))
    idempotency_key: Mapped[str] = mapped_column(String(80))
    recorded_by: Mapped[str] = mapped_column(ForeignKey("users.id"))
    paid_at: Mapped[datetime] = mapped_column(DateTime(timezone=True))
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=now)
    __table_args__ = (
        UniqueConstraint("payroll_id", "idempotency_key"),
        UniqueConstraint("payroll_id", "method", "reference"),
        CheckConstraint("amount_vnd > 0"),
        CheckConstraint("method in ('cash','bank_transfer')"),
    )


class ApprovalDefinition(Identity, Base):
    __tablename__ = "approval_definitions"
    branch_id: Mapped[str] = mapped_column(ForeignKey("branches.id"), index=True)
    kind: Mapped[str] = mapped_column(String(20))
    version: Mapped[int] = mapped_column(Integer)
    active: Mapped[bool] = mapped_column(Boolean)
    steps: Mapped[list] = mapped_column(JSONB)
    actor_id: Mapped[str] = mapped_column(ForeignKey("users.id"))
    reason: Mapped[str] = mapped_column(String(500))
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=now)
    __table_args__ = (UniqueConstraint("branch_id", "kind", "version"),)


class ApprovalCase(Identity, Base):
    __tablename__ = "approval_cases"
    branch_id: Mapped[str] = mapped_column(ForeignKey("branches.id"), index=True)
    definition_id: Mapped[str] = mapped_column(ForeignKey("approval_definitions.id"))
    kind: Mapped[str] = mapped_column(String(20))
    object_id: Mapped[str] = mapped_column(String(36), index=True)
    employee_id: Mapped[str] = mapped_column(ForeignKey("employees.id"))
    cycle: Mapped[int] = mapped_column(Integer)
    object_version: Mapped[int] = mapped_column(Integer)
    version: Mapped[int] = mapped_column(Integer, default=1)
    steps: Mapped[list] = mapped_column(JSONB)
    blocked_users: Mapped[list] = mapped_column(JSONB)
    current_step: Mapped[int] = mapped_column(Integer, default=0)
    current_reviewers: Mapped[list] = mapped_column(JSONB)
    status: Mapped[str] = mapped_column(String(20), default="pending")
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=now)
    __table_args__ = (UniqueConstraint("kind", "object_id", "cycle"),)


class ApprovalCaseEvent(Identity, Base):
    __tablename__ = "approval_case_events"
    case_id: Mapped[str] = mapped_column(ForeignKey("approval_cases.id"), index=True)
    version: Mapped[int] = mapped_column(Integer)
    actor_id: Mapped[str] = mapped_column(ForeignKey("users.id"))
    action: Mapped[str] = mapped_column(String(24))
    reason: Mapped[str] = mapped_column(Text)
    snapshot: Mapped[dict] = mapped_column(JSONB)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=now)
    __table_args__ = (UniqueConstraint("case_id", "version"),)


class AttendancePolicy(Identity, Base):
    __tablename__ = "attendance_policies"
    branch_id: Mapped[str] = mapped_column(ForeignKey("branches.id"), index=True)
    version: Mapped[int] = mapped_column(Integer)
    config: Mapped[dict] = mapped_column(JSONB)
    actor_id: Mapped[str] = mapped_column(ForeignKey("users.id"))
    reason: Mapped[str] = mapped_column(String(500))
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=now)
    __table_args__ = (UniqueConstraint("branch_id", "version"),)


class AttendanceCredential(Base):
    __tablename__ = "attendance_credentials"
    id: Mapped[str] = mapped_column(String(1024), primary_key=True)
    user_id: Mapped[str] = mapped_column(ForeignKey("users.id"), index=True)
    branch_id: Mapped[str] = mapped_column(ForeignKey("branches.id"))
    public_key: Mapped[bytes] = mapped_column(LargeBinary)
    sign_count: Mapped[int] = mapped_column(BigInteger)
    label: Mapped[str] = mapped_column(String(80))
    backed_up: Mapped[bool] = mapped_column(Boolean)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=now)
    revoked_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True))


class AttendanceChallenge(Identity, Base):
    __tablename__ = "attendance_challenges"
    user_id: Mapped[str] = mapped_column(ForeignKey("users.id"), index=True)
    branch_id: Mapped[str] = mapped_column(ForeignKey("branches.id"))
    auth_session_id: Mapped[str] = mapped_column(ForeignKey("auth_sessions.id"))
    purpose: Mapped[str] = mapped_column(String(24))
    display_binding: Mapped[str | None] = mapped_column(String(64))
    presence_code: Mapped[str | None] = mapped_column(String(8))
    witness_id: Mapped[str | None] = mapped_column(ForeignKey("users.id"))
    witnessed_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True))
    nonce: Mapped[bytes] = mapped_column(LargeBinary)
    assignment_id: Mapped[str | None] = mapped_column(ForeignKey("assignments.id"))
    attendance_session_id: Mapped[str | None] = mapped_column(
        ForeignKey(
            "attendance_sessions.id",
            use_alter=True,
            name="fk_attendance_challenge_session",
        )
    )
    policy_id: Mapped[str | None] = mapped_column(ForeignKey("attendance_policies.id"))
    face_session_id: Mapped[str | None] = mapped_column(String(120))
    expires_at: Mapped[datetime] = mapped_column(DateTime(timezone=True))
    consumed_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True))


class ShiftPresence(Base):
    __tablename__ = "shift_presence"
    session_id: Mapped[str] = mapped_column(ForeignKey("attendance_sessions.id"),primary_key=True)
    data: Mapped[dict] = mapped_column(JSONB)


class AttendanceSession(Identity, Base):
    __tablename__ = "attendance_sessions"
    branch_id: Mapped[str] = mapped_column(ForeignKey("branches.id"), index=True)
    employee_id: Mapped[str] = mapped_column(ForeignKey("employees.id"), index=True)
    user_id: Mapped[str] = mapped_column(ForeignKey("users.id"), index=True)
    assignment_id: Mapped[str] = mapped_column(ForeignKey("assignments.id"))
    start_at: Mapped[datetime] = mapped_column(DateTime(timezone=True))
    end_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True))
    status: Mapped[str] = mapped_column(String(24), default="open")
    correction_id: Mapped[str | None] = mapped_column(
        ForeignKey("work_corrections.id"), unique=True
    )
    version: Mapped[int] = mapped_column(Integer, default=1)
    __table_args__ = (
        Index(
            "uq_attendance_open_user",
            "user_id",
            unique=True,
            postgresql_where=text("status='open'"),
        ),
        CheckConstraint(
            "status IN ('open','pending_review','abandoned') AND ((status='open' AND end_at IS NULL) OR (status<>'open' AND end_at>start_at))"
        ),
    )


class CheckoutPlan(Identity, Base):
    """Append-only permission to leave early, never a clock event."""
    __tablename__ = "checkout_plans"
    session_id: Mapped[str] = mapped_column(ForeignKey("attendance_sessions.id"))
    actor_id: Mapped[str] = mapped_column(ForeignKey("users.id"))
    version: Mapped[int] = mapped_column(Integer)
    end_at: Mapped[datetime] = mapped_column(DateTime(timezone=True))
    reason: Mapped[str] = mapped_column(String(500))
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=now)
    __table_args__ = (UniqueConstraint("session_id", "version"),)


class AttendanceEvent(Identity, Base):
    __tablename__ = "attendance_events"
    session_id: Mapped[str] = mapped_column(
        ForeignKey("attendance_sessions.id"), index=True
    )
    challenge_id: Mapped[str | None] = mapped_column(
        ForeignKey("attendance_challenges.id"), unique=True
    )
    credential_id: Mapped[str | None] = mapped_column(
        ForeignKey("attendance_credentials.id")
    )
    actor_id: Mapped[str] = mapped_column(ForeignKey("users.id"))
    kind: Mapped[str] = mapped_column(String(24))
    server_time: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=now)
    proof: Mapped[dict] = mapped_column(JSONB)
    __table_args__ = (
        CheckConstraint(
            "kind IN ('in','out','abandon')", name="ck_attendance_event_kind"
        ),
    )


class AttendanceFace(Identity, Base):
    __tablename__ = "attendance_faces"
    user_id: Mapped[str] = mapped_column(ForeignKey("users.id"), index=True)
    branch_id: Mapped[str] = mapped_column(ForeignKey("branches.id"), index=True)
    employee_id: Mapped[str] = mapped_column(ForeignKey("employees.id"))
    image_encrypted: Mapped[str | None] = mapped_column(Text, deferred=True)
    consent: Mapped[str] = mapped_column(String(120))
    status: Mapped[str] = mapped_column(String(24), default="pending")
    version: Mapped[int] = mapped_column(Integer, default=1)
    reviewer_id: Mapped[str | None] = mapped_column(ForeignKey("users.id"))
    reason: Mapped[str] = mapped_column(String(500), default="")
    expires_at: Mapped[datetime] = mapped_column(DateTime(timezone=True))
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=now)
    __table_args__ = (
        Index(
            "uq_attendance_face_live",
            "user_id",
            "branch_id",
            unique=True,
            postgresql_where=text("status IN ('pending','approved')"),
        ),
        CheckConstraint("status IN ('pending','approved','revoked','expired')"),
        CheckConstraint(
            "reviewer_id IS NULL OR reviewer_id<>user_id",
            name="ck_attendance_face_independent",
        ),
        CheckConstraint(
            "(status IN ('pending','approved') AND image_encrypted IS NOT NULL) OR (status IN ('revoked','expired') AND image_encrypted IS NULL)",
            name="ck_attendance_face_payload",
        ),
    )


class StaffConversation(Identity, Base):
    __tablename__ = "staff_conversations"
    branch_id: Mapped[str] = mapped_column(ForeignKey("branches.id"), index=True)
    title: Mapped[str] = mapped_column(String(120))
    members: Mapped[list] = mapped_column(JSONB)
    direct_key: Mapped[str | None] = mapped_column(String(80))
    created_by: Mapped[str] = mapped_column(ForeignKey("users.id"))
    privacy: Mapped[str] = mapped_column(
        String(12), default="private", server_default="private"
    )
    avatar_url: Mapped[str | None] = mapped_column(Text)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=now)
    __table_args__ = (
        UniqueConstraint("branch_id", "direct_key"),
        CheckConstraint(
            "privacy = 'private' OR (privacy = 'public' AND direct_key IS NULL)",
            name="ck_staff_conversations_privacy",
        ),
    )


class StaffMessage(Identity, Base):
    __tablename__ = "staff_messages"
    conversation_id: Mapped[str] = mapped_column(
        ForeignKey("staff_conversations.id"), index=True
    )
    sender_id: Mapped[str] = mapped_column(ForeignKey("users.id"))
    kind: Mapped[str] = mapped_column(String(16), default="text", server_default="text")
    payload: Mapped[dict] = mapped_column(JSONB, default=dict, server_default="{}")
    file_data: Mapped[bytes | None] = mapped_column(LargeBinary)
    reminder_sent: Mapped[bool] = mapped_column(
        Boolean, default=False, server_default="false"
    )
    body: Mapped[str] = mapped_column(String(2000))
    client_key: Mapped[str] = mapped_column(String(80))
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=now)
    __table_args__ = (
        UniqueConstraint("sender_id", "client_key"),
        CheckConstraint(
            "kind in ('text','image','document','poll','reminder')",
            name="ck_staff_message_kind",
        ),
    )


class StaffServiceRequest(Identity, Base):
    __tablename__ = "staff_service_requests"
    branch_id: Mapped[str] = mapped_column(ForeignKey("branches.id"), index=True)
    user_id: Mapped[str] = mapped_column(ForeignKey("users.id"), index=True)
    kind: Mapped[str] = mapped_column(String(24))
    amount_vnd: Mapped[int | None] = mapped_column(BigInteger)
    details: Mapped[dict] = mapped_column(
        JSONB, default=dict, server_default=text("'{}'::jsonb")
    )
    reason: Mapped[str] = mapped_column(String(1000))
    status: Mapped[str] = mapped_column(String(16), default="pending")
    decision_reason: Mapped[str] = mapped_column(String(1000), default="")
    decided_by: Mapped[str | None] = mapped_column(ForeignKey("users.id"))
    version: Mapped[int] = mapped_column(Integer, default=1)
    client_key: Mapped[str] = mapped_column(String(80))
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=now)
    __table_args__ = (
        UniqueConstraint("user_id", "client_key"),
        CheckConstraint(
            "kind in ('advance','salary_review','position_review','feedback','late_arrival','early_departure','leave_workplace','shift_cover','shift_rotation')",
            name="ck_staff_service_requests_kind",
        ),
        CheckConstraint("status in ('pending','approved','rejected','cancelled')"),
        CheckConstraint("amount_vnd IS NULL OR amount_vnd > 0"),
    )


class AccountProfile(Base):
    __tablename__ = "account_profiles"
    user_id: Mapped[str] = mapped_column(ForeignKey("users.id"), primary_key=True)
    data: Mapped[dict] = mapped_column(JSONB, default=dict)
    version: Mapped[int] = mapped_column(Integer, default=1)
    __table_args__ = (CheckConstraint("version >= 1"),)


class PayrollFundConfig(Base):
    __tablename__ = "payroll_fund_configs"
    user_id: Mapped[str] = mapped_column(ForeignKey("users.id"), primary_key=True)
    data: Mapped[dict] = mapped_column(JSONB, default=dict)
    version: Mapped[int] = mapped_column(Integer, default=1)
    __table_args__ = (CheckConstraint("version >= 1"),)


class StaffMessageRead(Base):
    __tablename__ = "staff_message_reads"
    user_id: Mapped[str] = mapped_column(ForeignKey("users.id"), primary_key=True)
    message_id: Mapped[str] = mapped_column(
        ForeignKey("staff_messages.id"), primary_key=True
    )


class OwnerHrmSettings(Base):
    __tablename__ = "owner_hrm_settings"
    branch_id: Mapped[str] = mapped_column(ForeignKey("branches.id"), primary_key=True)
    section: Mapped[str] = mapped_column(String(30), primary_key=True)
    version: Mapped[int] = mapped_column(Integer, default=1)
    values: Mapped[dict] = mapped_column(JSONB, default=dict)


class PasswordEmailReset(Identity, Base):
    __tablename__ = "password_email_resets"
    email: Mapped[str] = mapped_column(String(120), unique=True)
    user_id: Mapped[str | None] = mapped_column(ForeignKey("users.id"))
    challenge_hash: Mapped[str] = mapped_column(String(64), unique=True)
    code_hash: Mapped[str] = mapped_column(String(64))
    expires_at: Mapped[datetime] = mapped_column(DateTime(timezone=True))
    sent_at: Mapped[datetime] = mapped_column(DateTime(timezone=True))
    attempts: Mapped[int] = mapped_column(Integer, default=0)
    consumed_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True))


class OwnerEmailVerification(Identity, Base):
    __tablename__ = "owner_email_verifications"
    email: Mapped[str] = mapped_column(String(120), unique=True)
    challenge_hash: Mapped[str] = mapped_column(String(64), unique=True)
    code_hash: Mapped[str] = mapped_column(String(64))
    password_hash: Mapped[str] = mapped_column(Text)
    profile: Mapped[dict] = mapped_column(JSONB, default=dict)
    expires_at: Mapped[datetime] = mapped_column(DateTime(timezone=True))
    sent_at: Mapped[datetime] = mapped_column(DateTime(timezone=True))
    started_at: Mapped[datetime] = mapped_column(DateTime(timezone=True))
    attempts: Mapped[int] = mapped_column(Integer, default=0)
    sends: Mapped[int] = mapped_column(Integer, default=1)
    consumed_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True))


class PrivacyAcknowledgement(Identity, Base):
    __tablename__ = "privacy_acknowledgements"
    policy_version: Mapped[str] = mapped_column(String(32))
    purpose: Mapped[str] = mapped_column(String(32))
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=now)
