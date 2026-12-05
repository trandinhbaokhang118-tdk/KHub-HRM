import { createRequire } from "node:module";
import fs from "node:fs/promises";
const require = createRequire(
  new URL("../frontend/package.json", import.meta.url),
);
const { chromium, expect } = require("@playwright/test");
const browser = await chromium.launch({ channel: "msedge", headless: true });
const results = [];
const routes = [
  "/employees",
  "/employees/invitations",
  "/catalog/branches",
  "/catalog/shifts",
  "/catalog/permissions",
  "/recruitment/posts",
  "/recruitment/candidates",
  "/recruitment/channels",
  "/contracts",
  "/contract-templates",
  "/tasks",
  "/tasks/automatic",
  "/payroll",
  "/payroll/company",
  "/payroll/outstanding",
  "/payroll/credits",
  "/payroll/deductions",
  "/payroll/kpi",
  "/payroll/performance",
  "/payroll/insurance",
  "/internal/bulletins",
  "/internal/announcements",
  "/internal/policies",
  "/catalog/departments",
  "/catalog/positions",
  "/catalog/levels",
  "/catalog/areas",
  "/catalog/leave-types",
  ...[
    "allowance",
    "union",
    "standard",
    "factor",
    "hold",
    "raises",
    "staffing",
    "fines",
  ].map((x) => "/payroll-config/" + x),
  ...[
    "personnel",
    "hourly",
    "attendance",
    "devices",
    "punctuality",
    "salary",
    "fund",
    "raises",
    "tasks",
    "staffing",
  ].map((x) => "/reports/" + x),
];
try {
  for (const width of [1440, 390]) {
    const page = await browser.newPage({
      viewport: { width, height: 950 },
      reducedMotion: "reduce",
    });
    let errors = [];
    page.on("pageerror", (e) => errors.push(e.message));
    await page.route("**/api/**", async (route) => {
      const p = new URL(route.request().url()).pathname.replace("/api/v1", "");
      let body = [];
      if (process.env.LIST_AUDIT_SEED && p === "/task-rules")
        body = {
          items: [
            {
              id: "rule1",
              employee_id: "e1",
              name: "Nhân viên mẫu",
              title: "Kiểm tra đầu ca",
              description: "Kiểm tra khu vực",
              checklist: ["Vệ sinh"],
              weekdays: [0, 2, 4],
              run_time: "08:00",
              due_minutes: 60,
              next_run_at: "2026-12-07T01:00:00Z",
              active: true,
              version: 1,
              last_result: "Đã tạo việc",
            },
          ],
          total: 1,
        };
      else if (process.env.LIST_AUDIT_SEED && p === "/access/roles")
        body = {
          items: [
            {
              id: "r1",
              name: "Trưởng ca",
              description: "Quản lý công việc",
              permissions: ["tasks.read"],
              active: true,
              version: 1,
            },
          ],
          total: 1,
        };
      else if (process.env.LIST_AUDIT_SEED && p === "/access/grants")
        body = {
          items: [
            {
              id: "g1",
              name: "Nhân viên mẫu",
              role_name: "Trưởng ca",
              department_name: "Phục vụ",
              active: true,
              effective: true,
              version: 1,
            },
          ],
          total: 1,
          legacy: [],
        };
      else if (p === "/access/grants")
        body = { items: [], total: 0, legacy: [] };
      else if (p === "/access/roles") body = { items: [], total: 0 };
      else if (p === "/auth/refresh") body = { access_token: "fixture" };
      else if (p === "/me")
        body = {
          id: "owner",
          name: "Owner",
          role: "owner",
          employee_id: "e1",
          can_manage_branch: true,
          mfa_verified: true,
          branch: { id: "b", name: "Khub", active: true },
        };
      else if (p === "/branches")
        body = [{ id: "b", name: "Khub", active: true }];
      else if (p === "/payroll/access")
        body = { enabled: true, plan_name: "KH10" };
      else if (p === "/payroll/company")
        body = { items: [], branches: [], totals: {}, month: "2026-12" };
      else if (p.startsWith("/hr-reports/"))
        body = {
          kind: p.split("/").pop(),
          month: "2026-12",
          availability: "available",
          source: "Fixture",
          notes: [],
          totals: {},
          columns: [
            { key: "name", label: "Nhân viên" },
            { key: "value", label: "Giá trị" },
          ],
          items: [],
        };
      else if (p === "/contract-records")
        body = {
          items: [],
          total: 0,
          summary: { effective: 0, soon: 0, expired: 0, missing: 0 },
        };
      else if (
        [
          "/employees",
          "/recruitment/posts",
          "/recruitment/candidates",
          "/staff-tasks",
          "/task-rules",
          "/catalog",
          "/payroll",
          "/payroll/outstanding",
          "/payroll/vouchers",
          "/payroll/kpi",
          "/internal-posts",
          "/payroll-policies",
        ].includes(p)
      )
        body = { items: [], total: 0, has_more: false };
      await route.fulfill({ json: body });
    });
    for (const path of process.env.LIST_AUDIT_ROUTES
      ? process.env.LIST_AUDIT_ROUTES.split(",")
      : routes) {
      errors = [];
      await page.goto("http://localhost:5173" + path);
      await page.locator(".sidebar-list-page").waitFor();
      await page
        .locator(".sidebar-list-page table")
        .first()
        .waitFor({ timeout: 10000 })
        .catch(() => {});
      const table = page.locator(".sidebar-list-page table:visible").first();
      const row = {
        width,
        path,
        errors: [...errors],
        table: await table.count(),
      };
      if (row.table) {
        row.headers = await table.locator("thead th").allTextContents();
        row.font = await table
          .locator("thead th")
          .first()
          .evaluate((e) => ({
            size: getComputedStyle(e).fontSize,
            family: getComputedStyle(e).fontFamily,
          }));
        expect(row.font.size, path).toBe("14px");
      }
      if (!row.table)
        row.content = (
          await page.locator(".sidebar-list-page").innerText()
        ).slice(0, 650);
      row.overflow = await page.evaluate(
        () => document.documentElement.scrollWidth > innerWidth,
      );
      if (process.env.LIST_AUDIT_SEED && path === "/tasks/automatic") {
        await expect(table).toContainText("Kiểm tra đầu ca");
        await page
          .getByRole("button", { name: "Sửa quy tắc", exact: true })
          .click();
        await expect(page.getByRole("dialog")).toBeVisible();
        await page.keyboard.press("Escape");
      }
      if (process.env.LIST_AUDIT_SEED && path === "/catalog/permissions") {
        await expect(table).toContainText("Trưởng ca");
        await page
          .getByRole("button", { name: "Sửa vai trò Trưởng ca", exact: true })
          .click();
        await expect(page.getByRole("dialog")).toBeVisible();
        await page.keyboard.press("Escape");
      }
      expect(row.errors, path).toEqual([]);
      expect(row.overflow, path).toBe(false);
      expect(row.table, path).toBe(1);
      if (
        [
          "/tasks/automatic",
          "/catalog/permissions",
          "/payroll/credits",
        ].includes(path)
      )
        await page.screenshot({
          path: `.run/sidebar-${path.split("/").pop()}-${width}.png`,
        });
      results.push(row);
      console.log(JSON.stringify(row));
    }
    await page.close();
  }
} finally {
  await browser.close();
  await fs.writeFile(
    process.env.LIST_AUDIT_SEED
      ? ".run/sidebar-list-seeded.json"
      : process.env.LIST_AUDIT_ROUTES
        ? ".run/sidebar-list-final.json"
        : ".run/sidebar-list-audit.json",
    JSON.stringify(results, null, 2),
  );
}
