import { expect, it } from "vitest";
import {
  hasPermission,
  permissionForEmployee,
  routeAllowed,
  wholeBranchPermission,
} from "./access";
import type { Me } from "./types";

const employee = {
  id: "user",
  name: "Kiểm chứng",
  employee_id: "employee",
  mfa_enabled: false,
  mfa_verified: false,
  branch: {
    id: "branch",
    name: "Cơ sở",
    revision: 1,
    demo: false,
    rest_minutes: 660,
    daily_minutes: 480,
  },
  role: "employee",
  can_manage_branch: true,
  permissions: ["employees.read", "tasks.read", "tasks.write"],
  permission_scopes: {
    "employees.read": ["a", "b"],
    "tasks.read": null,
    "tasks.write": ["a"],
  },
} satisfies Me;

it("broad read access cannot widen a department write or enable financial routes", () => {
  expect(permissionForEmployee(employee, "tasks.read", "b")).toBe(true);
  expect(permissionForEmployee(employee, "tasks.write", "b")).toBe(false);
  expect(permissionForEmployee(employee, "tasks.write", "a")).toBe(true);
  expect(permissionForEmployee(employee, "tasks.write", null)).toBe(false);
  expect(wholeBranchPermission(employee, "employees.read")).toBe(false);
  expect(routeAllowed(employee, "/catalog/permissions")).toBe(false);
  expect(routeAllowed(employee, "/branches/foreign/subscription")).toBe(false);
  expect(routeAllowed(employee, "/schedule/automatic")).toBe(false);
  expect(routeAllowed(employee, "/reports/salary")).toBe(false);
});
it("explicit removal overrides a legacy manager flag and missing scope fails closed", () => {
  expect(hasPermission({ ...employee, permissions: [] }, "tasks.write")).toBe(
    false,
  );
  expect(
    permissionForEmployee(
      { ...employee, permission_scopes: {} },
      "tasks.write",
      "a",
    ),
  ).toBe(false);
  expect(hasPermission({ ...employee, role: "admin" }, "tasks.write")).toBe(
    false,
  );
});
