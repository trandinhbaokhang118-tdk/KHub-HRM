import type { Me } from "./types";

export function hasPermission(me: Me, permission: string) {
  if (me.role === "owner") return true;
  if (me.role !== "employee") return false;
  // Compatibility with a pre-migration server/legacy fixture; the backend is
  // authoritative and new responses always include the explicit list.
  return me.permissions
    ? me.permissions.includes(permission)
    : me.can_manage_branch;
}
export function hasAnyPermission(me: Me, ...permissions: string[]) {
  return permissions.some((code) => hasPermission(me, code));
}
export function permissionForEmployee(
  me: Me,
  permission: string,
  departmentId?: string | null,
) {
  if (!hasPermission(me, permission)) return false;
  if (me.role === "owner" || !me.permission_scopes) return true;
  const scope = me.permission_scopes?.[permission];
  return scope === null || (!!departmentId && !!scope?.includes(departmentId));
}
export function wholeBranchPermission(me: Me, permission: string) {
  return (
    hasPermission(me, permission) &&
    (me.role === "owner" ||
      !me.permission_scopes ||
      me.permission_scopes[permission] === null)
  );
}
export function routeAllowed(me: Me, path: string) {
  if (me.role === "owner") return true;
  if (path === "/settings/wifi" || path === "/attendance-qr") return false;
  if (
    path.startsWith("/access") ||
    path.startsWith("/payroll-config") ||
    path === "/organization" ||
    path === "/branches" ||
    path.startsWith("/branches/") ||
    path === "/contract-templates" ||
    [
      "/payroll/company",
      "/payroll/outstanding",
      "/catalog/branches",
      "/catalog/departments",
      "/catalog/leave-types",
      "/catalog/approval-workflow",
      "/catalog/permissions",
    ].includes(path)
  )
    return false;
  if (path.startsWith("/recruitment/"))
    return hasPermission(me, "recruitment.read");
  if (path === "/employees/invitations")
    return hasPermission(me, "employees.invite");
  if (path === "/employees") return hasPermission(me, "employees.read");
  if (path === "/approvals")
    return hasAnyPermission(
      me,
      "attendance.review",
      "leave.review",
      "swaps.review",
      "tasks.review",
      "employees.write",
    );
  if (path === "/schedule/automatic")
    return hasPermission(me, "schedule.optimize");
  if (path === "/schedule/review") return hasPermission(me, "schedule.publish");
  if (path.startsWith("/schedule")) return hasPermission(me, "schedule.read");
  if (path === "/shifts" || path === "/catalog/shifts")
    return hasPermission(me, "schedule.write");
  if (
    ["/catalog/positions", "/catalog/levels", "/catalog/areas"].includes(path)
  )
    return hasPermission(me, "catalog.read");
  if (path === "/tasks/automatic") return hasPermission(me, "tasks.automation");
  if (path === "/tasks") return true;
  if (path.startsWith("/reports/"))
    return (
      !["/reports/salary", "/reports/fund", "/reports/raises"].includes(path) &&
      hasPermission(me, "reports.read")
    );
  return true;
}

export type AccessRole = {
  id: string;
  name: string;
  description: string;
  permissions: string[];
  active: boolean;
  version: number;
};
export type AccessPermission = {
  code: string;
  group: string;
  label: string;
  department_supported: boolean;
  dependencies: string[];
};
export type AccessGrant = {
  id: string;
  role_id: string;
  user_id: string;
  department_id: string | null;
  active: boolean;
  version: number;
  role_name: string;
  name: string;
  department_name: string | null;
  effective: boolean;
  legacy_management: boolean;
};
