import type { WorkflowProgress } from "./ApprovalWorkflows";
export type Task = {
  workflow?: WorkflowProgress | null;
  id: string;
  employee_id: string;
  department_id?: string | null;
  name: string;
  title: string;
  description: string;
  due_at: string;
  checklist: { label: string; done: boolean }[];
  status: "assigned" | "submitted" | "completed" | "cancelled";
  version: number;
  overdue: boolean;
  allow_late?: boolean;
  priority?: "low" | "medium" | "high";
  require_photo?: boolean;
  min_photos?: number;
  camera_only?: boolean;
  notify_completion?: boolean;
  history: {
    action: string;
    reason: string;
    created_at: string;
    actor: string;
  }[];
};
