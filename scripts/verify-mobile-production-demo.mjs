// Production bundle smoke with fixture API; not real authentication or attendance UAT.
import { createRequire } from "node:module";
import fs from "node:fs/promises";
const require = createRequire(
  new URL("../frontend/package.json", import.meta.url),
);
const { chromium, expect } = require("@playwright/test");
const dir = "docs/verification/mobile-local-2026-12-01/browser";
await fs.mkdir(dir, { recursive: true });
const browser = await chromium.launch({ channel: "msedge", headless: true });
const results = [];

try {
  for (const width of [360, 390, 1440]) {
    const page = await browser.newPage({
      viewport: { width, height: 900 },
      reducedMotion: "reduce",
    });
    page.setDefaultTimeout(15000);
    page.setDefaultNavigationTimeout(45000);
    const errors = [];
    page.on("pageerror", (e) => errors.push(e.message));
    let open = false,
      failed = false;
    const writes = [];
    const branch = { id: "b", name: "KHub Coffee · Nguyễn Huệ", active: true };
    await page.route("**/api/**", async (route) => {
      const r = route.request(),
        p = new URL(r.url()).pathname.replace("/api/v1", "");
      let body = [],
        status = 200;
      if (p === "/auth/refresh") body = { access_token: "fixture" };
      else if (p === "/me")
        body = {
          id: "u",
          role: "employee",
          name: "Nguyễn Minh An",
          login: "employee@example.test",
          employee_id: "e",
          permissions: [],
          can_manage_branch: false,
          branch,
        };
      else if (p === "/branches") body = [branch];
      else if (p === "/attendance-device/status") {
        if (failed) {
          status = 503;
          body = { message: "Không tải được trạng thái" };
        } else
          body = {
            policy: null,
            policy_version: 0,
            face_provider_configured: false,
            devices: [],
            face: null,
            open_session: open
              ? { id: "s", start_at: "2026-11-30T00:00:00Z", status: "open" }
              : null,
            shifts: [],
          };
      } else if (p === "/attendance-device/sessions")
        body = { items: [], total: 0 };
      else if (p === "/attendance/work")
        body = { month: "2026-11", seconds: 36000, days: [] };
      else if (p === "/staff-tasks") body = { items: [], total: 0 };
      else if (p === "/attendance/corrections") body = { items: [], total: 0 };
      else if (p === "/attendance-calendar")
        body = { items: [], total: 0, week: "2026-11-30" };
      else if (p === "/payroll/deliveries") body = [];
      else if (p === "/payroll" || p === "/internal-posts")
        body = { items: [], total: 0 };
      if (r.method() === "POST" && !p.startsWith("/auth/")) writes.push(p);
      await route.fulfill({ status, json: body });
    });
    await page.goto("http://127.0.0.1:5175/employee", {
      waitUntil: "domcontentloaded",
    });
    await expect(page.locator(".hrm-clock-action")).toContainText(
      "Chấm công vào ca",
    );
    await expect(page.locator(".hrm-month-summary")).toContainText("10");
    if (width < 700)
      await expect(page.locator(".employee-app-header > nav")).toBeHidden();
    await page.screenshot({ path: `${dir}/home-${width}.png`, fullPage: true });
    if (width < 700) {
      await expect(page.locator(".hrm-bottom-nav")).toBeVisible();
      expect(
        await page
          .locator(".hrm-bottom-nav a")
          .first()
          .evaluate((e) => e.getBoundingClientRect().height),
      ).toBeGreaterThanOrEqual(44);
    }
    expect(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth,
      ),
    ).toBe(true);
    open = true;
    await page.goto("http://127.0.0.1:5175/employee", {
      waitUntil: "domcontentloaded",
    });
    await expect(page.locator(".hrm-clock-action")).toContainText(
      "Chấm công ra ca",
    );
    failed = true;
    await page.reload();
    await expect(page.locator(".hrm-clock-state")).toContainText(
      "Chưa tải được",
    );
    expect(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth,
      ),
    ).toBe(true);
    expect(errors).toEqual([]);
    expect(writes).toEqual([]);
    results.push({
      width,
      home: true,

      errorState: true,
      noWrites: true,
      pageErrors: errors,
    });
    await page.close();
  }
} finally {
  await browser.close();
}
await fs.writeFile(`${dir}/results.json`, JSON.stringify(results, null, 2));
console.log(JSON.stringify(results));
