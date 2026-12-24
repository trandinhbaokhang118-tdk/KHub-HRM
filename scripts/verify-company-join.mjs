import {
  chromium,
  webkit,
  expect,
} from "../frontend/node_modules/@playwright/test/index.mjs";

const base = process.env.BASE_URL || "http://localhost:5173";
const browser = process.env.WEBKIT
  ? await webkit.launch()
  : await chromium.launch({ channel: "msedge" });
try {
  const page = await browser.newPage({
    viewport: { width: 390, height: 844 },
    serviceWorkers: "block",
  });
  const errors = [];
  page.on("pageerror", (error) => errors.push(error.message));
  const branch = { id: "b", name: "Cơ sở hiện tại", active: true };
  let registrations = 0;
  await page.route("**/api/**", (route) => {
    const path = new URL(route.request().url()).pathname.replace("/api/v1", "");
    if (path === "/auth/register") registrations++;
    const data = {
      "/auth/refresh": { access_token: "fixture" },
      "/me": {
        id: "u",
        employee_id: "e",
        name: "Nhân viên",
        role: "employee",
        branch,
        permissions: [],
        permission_scopes: {},
      },
      "/branches": [branch],
      "/periods": [],
      "/notifications": [],
      "/attendance/work": { days: [], seconds: 0 },
      "/payroll": { items: [], total: 0 },
      "/staff-tasks": { items: [], total: 0 },
      "/attendance/daily-summary": {},
    }[path];
    return route.fulfill({ status: data ? 200 : 404, json: data || {} });
  });
  await page.goto(base + "/employee/account?view=company");
  await page.getByText("Gia nhập công ty", { exact: true }).click();
  await page.getByRole("button", { name: "Tiếp tục" }).click();
  await expect(
    page.getByRole("heading", { name: "Tài khoản đã có công ty" }),
  ).toBeVisible();
  await expect(page.locator(".kh-company-join")).toContainText(branch.name);
  await expect(page.locator("input[name=invitation]")).toHaveCount(0);
  await page.getByRole("button", { name: "Về tài khoản" }).click();
  await expect(page).toHaveURL(base + "/employee/account");
  expect(registrations).toBe(0);
  expect(errors).toEqual([]);
  console.log("Company membership notice and return OK");
} finally {
  await browser.close();
}
