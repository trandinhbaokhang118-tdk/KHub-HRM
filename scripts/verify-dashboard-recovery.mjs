import { webkit, expect } from "../frontend/node_modules/@playwright/test/index.mjs";

// Serve Vite or a production preview locally. No real sign-in is performed.
const base = process.argv[2] || "http://127.0.0.1:5173";
const browser = await webkit.launch();
try {
  await Promise.all(["once", "persistent", "manager"].map(async (scenario) => {
    const page = await browser.newPage({
      isMobile: true, hasTouch: true, viewport: { width: 390, height: 844 },
      serviceWorkers: "block",
    });
    const manager = scenario === "manager";
    const branch = { id: "b", name: "KHub Coffee - Chi nhánh trung tâm thành phố", active: true, wifi_configured: true };
    const me = {
      id: "u", name: "Demo", role: manager ? "employee" : "owner",
      can_manage_branch: true, branch,
      permissions: ["employees.read", "reports.read", "schedule.read", "attendance.review"],
      permission_scopes: { "employees.read": null },
    };
    let logins = 0, loads = 0, failures = manager ? 0 : scenario === "once" ? 1 : 2;
    const errors = [];
    page.on("pageerror", (error) => errors.push(error.message));
    await page.route("**/api/**", (route) => {
      const path = new URL(route.request().url()).pathname.replace("/api/v1", "");
      if (path === "/auth/login") logins++;
      if (path === "/auth/refresh" && !logins)
        return route.fulfill({ status: 401, json: {} });
      const data = {
        "/auth/login": { access_token: "fixture" },
        "/auth/refresh": { access_token: "fixture" },
        "/me": me, "/branches": [branch], "/periods": [], "/notifications": [],
        "/attendance/work": { days: [], seconds: 0 },
        "/payroll": { items: [], total: 0 },
        "/hr-reports/fund": { totals: {}, rows: [] },
        "/hr-reports/punctuality": { totals: {}, rows: [] },
        "/payroll-policies/fund/configuration": { data: null },
        "/staff-tasks": { items: [], total: 0 }, "/attendance/daily-summary": {},
      }[path];
      return route.fulfill({ status: data ? 200 : 404, json: data || {} });
    });
    await page.route(/\/(?:Dashboard\.tsx|Dashboard-[\w-]+\.js)(?:\?.*)?$/, (route) => {
      loads++;
      if (loads <= failures) return route.fulfill({ status: 404, body: "" });
      return route.continue();
    });
    await page.goto(base + "/login");
    await page.locator("input[name=login]").fill("demo@example.test");
    await page.locator("input[name=password]").fill("Example-Only-123!");
    await page.locator("form button[type=submit]").first().click();
    if (scenario === "persistent") {
      await expect.poll(() => loads, { timeout: 20000 }).toBe(2);
      const retry = page.getByRole("button", { name: "Tải lại", exact: true });
      await expect(retry).toBeVisible();
      await retry.click();
    }
    await expect(page.locator(manager ? ".od-hero" : ".owner-mobile-home"))
      .toBeVisible({ timeout: 20000 });
    if (scenario === "once") {
      const date = page.locator(".omh-date");
      const panel = page.getByRole("dialog", { name: "Chọn ngày tổng quan" });
      for (const width of [320, 360, 375, 390, 414, 430, 700]) {
        await page.setViewportSize({ width, height: 844 });
        await expect(date).toHaveAccessibleName(/^Chọn ngày \d{2}\/\d{2}\/\d{4}$/);
        expect(await date.evaluate((el) => el.scrollWidth <= el.clientWidth &&
          el.getBoundingClientRect().right <= el.closest(".omh-filters").getBoundingClientRect().right + 1)).toBe(true);
        await date.click();
        await expect(panel).toBeVisible();
        expect(await panel.evaluate((el) => el.getBoundingClientRect().left >= 0 &&
          el.getBoundingClientRect().right <= innerWidth &&
          document.documentElement.scrollWidth <= innerWidth)).toBe(true);
        const day = panel.locator(".calendar-field-days button[data-outside=false][aria-pressed=false]").first();
        const next = await day.getAttribute("aria-label");
        await day.click();
        await expect(date).toContainText(next);
        await expect(panel).toBeHidden();
      }
    }
    expect(logins).toBe(1);
    expect(loads).toBe(failures + 1);
    expect(errors).toEqual([]);
    console.log(scenario, "PASS", { logins, loads });
  }));
} finally {
  await browser.close();
}
