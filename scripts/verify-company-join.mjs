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
  let joined = false;
  const second = { id: "second", name: "F&B", active: true, role: "employee" };
  await page.route("**/api/**", (route) => {
    const path = new URL(route.request().url()).pathname.replace("/api/v1", "");
    if (path === "/auth/register") registrations++;
    if (path === "/workplaces/join") {
      expect(route.request().method()).toBe("POST");
      const code = route.request().postDataJSON().invitation;
      if (code === "a".repeat(43))
        return route.fulfill({
          status: 422,
          json: { message: "Mã mời đã hết hạn." },
        });
      expect(route.request().postDataJSON()).toEqual({ invitation: "b".repeat(43) });
      joined = true;
      return route.fulfill({ status: 201, json: second });
    }
    const switched = route.request().headers()["x-branch-id"] === second.id;
    if (switched) expect(joined).toBe(true);
    const data = {
      "/workplaces": joined
        ? [{ ...branch, role: "employee" }, second]
        : [{ ...branch, role: "employee" }],
      "/auth/refresh": { access_token: "fixture" },
      "/me": {
        id: "u",
        employee_id: "e",
        name: "Nhân viên",
        role: "employee",
        branch: switched ? second : branch,
        login: "staff@example.test",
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
  const code = page.locator("input[name=invitation]");
  const join = page.getByRole("button", { name: "Gia nhập chi nhánh" });
  await code.fill("a".repeat(43));
  await join.click();
  await expect(page.getByRole("alert")).toContainText("hết hạn");
  expect(joined).toBe(false);
  await code.fill("b".repeat(43));
  const selected = page.waitForRequest(
    (r) =>
      r.url().endsWith("/api/v1/me") &&
      r.headers()["x-branch-id"] === second.id,
    { timeout: 15000 },
  );
  await join.click();
  await selected;
  await expect(page).toHaveURL(base + "/employee");
  await page.waitForLoadState("networkidle");
  await page.goto(base + "/employee/account?view=switch-company");
  await expect(page.getByRole("button", { name: /F&B/ })).toBeDisabled();
  const original = page.getByRole("button", { name: /Cơ sở hiện tại/ });
  await expect(original).toBeEnabled();
  const back = page.waitForRequest(
    (r) =>
      r.url().endsWith("/api/v1/me") &&
      r.headers()["x-branch-id"] === branch.id,
    { timeout: 15000 },
  );
  await original.click();
  await back;
  await page.waitForLoadState("networkidle");
  expect(registrations).toBe(0);
  expect(errors).toEqual([]);
  console.log("Expired code, join and switch back OK");
} finally {
  await browser.close();
}
