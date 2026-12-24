export type Skill = { id: string; name: string };
export type Employee = {
  access_roles?: string[];
  directory_account?: boolean;
  email?: string;
  phone?: string;
  branch_id?: string;
  branch_name?: string;
  department_name?: string;
  position_id?: string | null;
  level_id?: string | null;
  area_id?: string | null;
  id: string;
  code: string;
  name: string;
  position: string;
  active: boolean;
  weekly_minutes: number;
  target_minutes: number;
  version: number;
  has_account: boolean;
  account_id: string | null;
  account_role?: "owner" | "admin" | "employee" | null;
  department_id: string | null;
  employment_status: "unspecified" | "probation" | "permanent" | "part_time";
  skills: { skill_id: string; level: number }[];
};
export type Me = {
  access_roles?: string[];
  has_work_profiles?: boolean;
  login?: string;
  permissions?: string[];
  permission_scopes?: Record<string, string[] | null>;
  legacy_management?: boolean;
  id: string;
  name: string;
  role: "owner" | "admin" | "employee";
  can_manage_branch: boolean;
  mfa_enabled: boolean;
  mfa_required?: boolean;
  mfa_verified: boolean;
  employee_id: string | null;
  branch: {
    show_positions?: boolean;
    require_identity?: boolean;
    onboarding_pending?: boolean;
    id: string;
    name: string;
    revision: number;
    demo: boolean;
    rest_minutes: number;
    daily_minutes: number;
  };
};
export type Period = {
  id: string;
  start_at: string;
  end_at: string;
  deadline: string;
  registration_open: boolean;
};
export type Requirement = {
  position_id?: string | null;
  id: string;
  label: string;
  headcount: number;
  skills: Record<string, number>;
};
export type Shift = {
  is_extra?: boolean;
  id: string;
  period_id: string;
  label: string;
  start_at: string;
  end_at: string;
  version: number;
  requirements: Requirement[];
};
export type ShiftTemplate = {
  settings?: {
    department_id?: string | null;
    break_start_minute?: number | null;
    break_end_minute?: number | null;
    late_grace_minutes?: number;
    early_grace_minutes?: number;
    require_checkout?: boolean;
    overtime?: boolean;
    work_time_mode?: "scheduled" | "actual";
    sort_order?: number;
    active?: boolean;
  };
  id?: string;
  version?: number;
  name: string;
  start_minute: number;
  end_minute: number;
  requirements: Omit<Requirement, "id">[];
};
export type Assignment = {
  id: string;
  employee_id: string;
  shift_id: string;
  requirement_id: string;
  locked: boolean;
};
export type Schedule = {
  id: string;
  period_id: string;
  revision: number;
  version: number;
  input_revision: number;
  state: "draft" | "published" | "superseded";
  staffing_overrides?: Record<string, number>;
  assignments: Assignment[];
};
export type Validation = {
  valid: boolean;
  violations: {
    rule: string;
    message: string;
    employee_id?: string;
    shift_id?: string;
  }[];
  shortage: {
    shift_id: string;
    requirement_id: string;
    label: string;
    missing: number;
  }[];
  assigned: number;
  required: number;
};
export type Availability = {
  id: string;
  employee_id: string;
  start_at: string;
  end_at: string;
};
export type OwnShift = {
  coworkers?: string[];
  teammates?: { employee_id: string; name: string }[];
  assignment_id: string;
  shift: Shift;
  requirement_id: string;
};
export type SharedShift = {
  assignment_id: string;
  employee_id: string;
  employee_name: string;
  department_id: string | null;
  department_name: string;
  requirement_id: string;
  shift: Shift;
};
export type SwapOption = {
  employee_id?: string;
  assignment_id: string;
  employee_name: string;
  shift: Shift;
};
export type Swap = {
  workflow?: import("./ApprovalWorkflows").WorkflowProgress | null;
  id: string;
  requester_id: string;
  recipient_id: string;
  requester_name: string;
  recipient_name: string;
  source_shift: Shift;
  target_shift: Shift;
  status: string;
  version: number;
  reason: string;
  created_at: string;
};
export type PayrollVoucherKind =
  | "credit"
  | "performance"
  | "debit"
  | "insurance";
export type PayrollVoucher = {
  id: string;
  kind: PayrollVoucherKind;
  employee_id: string;
  name: string;
  month: string;
  amount_vnd: number;
  employer_vnd: number;
  reference: string;
  reason: string;
  details: {
    social_employee_vnd?: number;
    health_employee_vnd?: number;
    unemployment_employee_vnd?: number;
    pit_vnd?: number;
  };
  incident_id: string | null;
  incident_title: string | null;
  assessment_id: string | null;
  assessment_score_bps: number | null;
  status:
    | "draft"
    | "pending_employee"
    | "acknowledged"
    | "approved"
    | "rejected"
    | "void";
  version: number;
  period_closed: boolean;
  created_at: string;
  history: { action: string; reason: string; created_at: string }[];
};
export type KpiCriterion = {
  name: string;
  target: string;
  actual: string;
  weight: string;
};
export type KpiAssessment = {
  id: string;
  employee_id: string;
  name: string;
  month: string;
  reference: string;
  criteria: KpiCriterion[];
  score_bps: number;
  note: string;
  status: "draft" | "approved" | "void";
  version: number;
  created_at: string;
  history: { action: string; reason: string; created_at: string }[];
};
export type CompanyPayroll = {
  organization_name: string;
  month: string;
  approved_vnd: number;
  paid_vnd: number;
  remaining_vnd: number;
  items: {
    id: string;
    name: string;
    draft_vnd: number;
    approved_vnd: number;
    paid_vnd: number;
    remaining_vnd: number;
    slips: number;
  }[];
};

export type HrReportKind =
  | "personnel"
  | "hourly"
  | "attendance"
  | "devices"
  | "punctuality"
  | "salary"
  | "fund"
  | "raises"
  | "tasks"
  | "staffing";

export type PayrollPolicyKind =
  | "fines"
  | "allowance"
  | "union"
  | "standard"
  | "factor"
  | "budget"
  | "hold"
  | "raises"
  | "staffing";
export type PayrollPolicy = {
  id: string;
  recipients: { id: string; name: string }[];
  kind: PayrollPolicyKind;
  version: number;
  effective_day: string;
  active: boolean;
  config: {
    amount_vnd?: number;
    employee_ids?: string[];
    agreement_reference?: string;
    days?: string;
    hours?: string;
    monthly_days?: (string | null)[];
    apply_on_payroll?: boolean;
    multiplier?: string;
    percent?: string;
    handling?: string;
    targets?: { position: string; headcount: number }[];
  };
  reference: string;
  reason: string;
  created_at: string;
};
export type PayrollPolicyPreview = {
  policy_id: string;
  version: number;
  kind: PayrollPolicyKind;
  month: string;
  fingerprint: string;
  items: {
    employee_id: string;
    name: string;
    before: number;
    basis?: "hourly" | "monthly";
    amount_vnd: number;
  }[];
};
export type HrReport = {
  kind: HrReportKind;
  month: string;
  timezone: string;
  availability: "available" | "unavailable";
  source: string;
  notes: string[];
  columns: { key: string; label: string }[];
  items: Record<string, string | number>[];
  totals: Record<string, number>;
};

export type InternalPostSummary = {
  id: string;
  kind: "bulletin" | "announcement" | "message" | "policy";
  read_count?: number;
  title: string;
  excerpt: string;
  latest_revision: number;
  active_revision: number | null;
  archived: boolean;
  version: number;
  acknowledged: boolean;
  created_at: string;
};
export type InternalPostDetail = InternalPostSummary & {
  revisions: {
    id: string;
    revision: number;
    title: string;
    body: string;
    published: boolean;
    created_at: string;
  }[];
  events: {
    action: string;
    reason: string;
    revision: number;
    created_at: string;
  }[];
};
export type InternalReceipts = {
  items: { employee_id: string; name: string; read_at: string | null }[];
  total: number;
  read: number;
  revision: number | null;
};

export type RuleOptions = {
  start: string | null;
  end: string | null;
  extra_times: string[];
  attendance: boolean;
  allow_late: boolean;
  notify_completion: boolean;
  reminder: number;
};
export type TaskRule = {
  options?: RuleOptions;
  min_photos: number;
  camera_only: boolean;
  require_photo: boolean;
  id: string;
  employee_id: string;
  name: string;
  title: string;
  description: string;
  checklist: string[];
  weekdays: number[];
  run_time: string;
  due_minutes: number;
  next_run_at: string;
  active: boolean;
  version: number;
  last_result: string;
};
export type TaskOccurrence = {
  id: string;
  run_at: string;
  status: "created" | "skipped";
  task_id: string | null;
  created_at: string;
};

export type ContractTemplate = {
  id: string;
  kind: "main" | "addendum";
  title: string;
  body: string;
  revision_id: string;
  version: number;
  active: boolean;
};
export type ContractTemplateVersion = {
  id: string;
  revision: number;
  title: string;
  body: string;
  created_at: string;
};
export type EmploymentContract = {
  id: string;
  code?: string | null;
  details?: {
    contract_type?: string;
    term_months?: number | null;
    signed_on?: string;
    signature_status?: string;
  };
  employee_id: string;
  employee_name: string;
  kind: "main" | "addendum";
  parent_id: string | null;
  title: string;
  latest_revision: number;
  active_revision: number | null;
  ended: boolean;
  version: number;
  start_at: string;
  end_at: string | null;
};
export type ContractVersion = {
  id: string;
  details?: EmploymentContract["details"];
  revision: number;
  title: string;
  body: string;
  template_revision_id: string | null;
  start_at: string;
  end_at: string | null;
  created_at: string;
  published: boolean;
};
export type ContractDetail = EmploymentContract & {
  revisions: ContractVersion[];
  events: {
    action: string;
    reason: string;
    revision: number;
    created_at: string;
  }[];
};

export type RecruitmentChannel = {
  id: string;
  name: string;
  active: boolean;
  version: number;
};
export type RecruitmentPost = {
  deleted?: boolean;
  candidate_count?: number;
  id: string;
  title: string;
  position: string;
  description: string;
  slots: number;
  hired: number;
  status: "draft" | "open" | "closed";
  version: number;
  created_at: string;
};
export type CandidateStatus =
  | "applied"
  | "interview"
  | "offered"
  | "hired"
  | "rejected";
export type RecruitmentCandidate = {
  id: string;
  name: string;
  email: string | null;
  notes: string;
  post_id: string;
  post_title: string;
  channel_id: string | null;
  channel_name: string | null;
  employee_id: string | null;
  status: CandidateStatus;
  version: number;
  created_at: string;
};
export type RecruitmentCandidateDetail = RecruitmentCandidate & {
  history: {
    action: string;
    reason: string;
    created_at: string;
    version: number;
  }[];
};

export type ApprovalKind = "leave" | "attendance" | "swap" | "profile" | "task";
export type ApprovalStatus = "pending" | "approved" | "rejected" | "cancelled";
export type Approval = {
  status?: ApprovalStatus;
  category?: string;
  workflow?: {
    case_id: string;
    step: number;
    total: number;
    status: string;
    label: string;
    can_act: boolean;
  } | null;
  id: string;
  kind: ApprovalKind | "early" | "late" | "cover" | "outside" | "rotate" | "advance" | "salary" | "position";
  name: string;
  recipient_name: string | null;
  label: string;
  start_at: string;
  end_at: string;
  target_label: string | null;
  target_start_at: string | null;
  target_end_at: string | null;
  reason: string;
  version: number;
  created_at: string;
};
export type ApprovalInbox = {
  items: Approval[];
  total: number;
  counts: Record<ApprovalKind, number> & Partial<Record<Approval["kind"], number>>;
  category_counts?: Record<string, number>;
  page: number;
  page_size: number;
};

export type Report = {
  items: {
    id: string;
    name: string;
    code: string;
    minutes: number;
    shifts: number;
    target_minutes: number;
  }[];
  total_minutes: number;
  total_assignments: number;
  published_revision: number | null;
};
export type Notice = {
  id: string;
  message: string;
  read: boolean;
  created_at: string;
  event_key?: string | null;
};
export type Candidate = {
  candidate_id: string;
  name: string;
  rule_score: number;
  reason_codes: string[];
  explanation: string;
  allocated_minutes: number;
};
export type Recommendation = {
  mode: string;
  message: string;
  candidates: Candidate[];
  prompt_version: string;
  input_hash: string;
  provider_config_version: string;
  provider?: "legacy" | "gemini" | "groq" | null;
};
export type Job = {
  id: string;
  status: string;
  result?: {
    solver_status: string;
    assignments: Omit<Assignment, "id">[];
    validation?: Validation;
    seconds: number;
    objective?: number;
    best_bound?: number;
    current_shortage?: Validation["shortage"];
    employee_hours?: {
      employee_id: string;
      target_minutes: number;
      registered_minutes: number;
      current_minutes: number;
      proposed_minutes: number | null;
    }[];
    message?: string;
  } | null;
};
export type PublicMetrics = {
  day: string;
  timezone: string;
  updated_at: string;
  refresh_seconds: number;
  active_employees: number;
  shifts_today: number;
  scheduled_minutes_today: number;
};
