import { createRequire } from "node:module";
const { chromium, expect } = createRequire(
  new URL("../frontend/package.json", import.meta.url),
)("@playwright/test");
const base = process.env.QA_URL || "http://127.0.0.1:5173";
const browser = await chromium.launch({ channel: "msedge", headless: true });
try {
  for (const width of [1440, 360])
    for (const role of ["owner", "employee"]) {
      const owner = role === "owner",
        branch = { id: "b", name: "KHub", active: true };
      const page = await browser.newPage({
        viewport: { width, height: 850 },
        serviceWorkers: "block",
        reducedMotion: "reduce",
      });
      const errors = [];
      page.on("pageerror", (e) => errors.push(e.message));
      let patches = 0;
      let bulkReads = 0;
      const rows = Array.from({ length: 12 }, (_, i) => ({
        id: String(i),
        read: i === 0,
        created_at: new Date().toISOString(),
        message: "Thông báo " + i + " " + "x".repeat(85),
      }));
      await page.route("**/api/**", (r) => {
        const path = new URL(r.request().url()).pathname.replace("/api/v1", "");
        if (r.request().method() === "PATCH") {
          if (path === "/notifications/read-all") {
            bulkReads++;
            const updated = rows.filter((row) => !row.read).length;
            rows.forEach((row) => (row.read = true));
            return r.fulfill({ json: { ok: true, updated } });
          }
          expect(path).toBe("/notifications/11");
          if (++patches === 1)
            return r.fulfill({
              status: 503,
              json: { detail: "Lỗi đọc thông báo" },
            });
          rows[11].read = true;
          return r.fulfill({ json: { ok: true } });
        }
        const data = {
          "/auth/refresh": { access_token: "fixture" },
          "/me": {
            id: role,
            role,
            employee_id: owner ? null : "e",
            name: "Kiểm thử",
            can_manage_branch: owner,
            branch,
            mfa_enabled: true,
            mfa_verified: true,
          },
          "/employees": { items: [], total: 0 },
          "/periods": [],
          "/branches": [branch],
          "/notifications": rows,
          "/mobile/operations": [
            {
              id: "notice:11",
              notification_id: "11",
              kind: "notification",
              title: "Lịch làm",
              body: rows[11].message,
              created_at: rows[11].created_at,
              read: rows[11].read,
            },
          ],
          "/notifications/unread-count": rows.filter((n) => !n.read).length,
          "/approvals": { items: [], total: 0, category_counts: {} },
          "/hr-reports/fund": { totals: {}, rows: [] },
          "/hr-reports/punctuality": { totals: {}, rows: [] },
          "/attendance/work": { days: [], seconds: 0 },
          "/payroll": { items: [], total: 0 },
        }[path];
        return r.fulfill(
          data !== undefined ? { json: data } : { status: 503, json: {} },
        );
      });
      await page.goto(base + (owner ? "/employees" : "/notifications"), {
        waitUntil: "domcontentloaded",
        timeout: 90000,
      });
      const bell = page.locator(".notice-button:visible").first();
      if (owner) await bell.click();
      const list = page.locator(
        owner ? ".notification-row" : ".employee-notice",
      );
      await expect(list).toHaveCount(12, { timeout: 15000 });
      const dialog = page.getByRole("dialog");
      await list.first().click();
      await expect(dialog).toContainText(rows[0].message);
      await page.keyboard.press("Escape");
      await expect(list.first()).toBeFocused();
      expect(patches).toBe(0);
      await list.last().click();
      await dialog.getByText("Thử lại", { exact: true }).click();
      await expect(dialog.getByText("Thử lại", { exact: true })).toHaveCount(0);
      await expect.poll(() => patches).toBe(2);
      await expect
        .poll(() =>
          page.evaluate(
            () => document.documentElement.scrollWidth <= innerWidth,
          ),
        )
        .toBe(true);
      await dialog.getByLabel("Quay lại thông báo").click();
      await expect(list.last()).toBeFocused();
      if (owner) {
        await expect(bell.locator(".brand-count")).toHaveText("10");
        const all = page.getByRole("button", {
          name: "Đánh dấu tất cả đã đọc",
        });
        await all.click();
        await expect(page.locator(".notification-row.unread")).toHaveCount(0);
        await expect(bell.locator(".brand-count")).toHaveCount(0);
        await expect(page.locator(".notification-popover")).toContainText(
          "Đã đánh dấu tất cả thông báo là đã đọc.",
        );
        await all.click();
        await expect(page.locator(".notification-popover")).toContainText(
          "Không có thông báo chưa đọc.",
        );
        expect(bulkReads).toBe(2);
        await page.keyboard.press("Escape");
        await expect(bell).toBeFocused();
      } else {
        patches = 0;
        rows[11].read = false;
        await page.goto(base + "/employee/messages");
        await page.locator(".hrm-operation-entry").click();
        await page.locator(".hrm-operation-item").click();
        await expect(page.locator(".khub-notice-detail")).toContainText(
          rows[11].message,
        );
        const retry = page.locator(".error-box:visible").getByText("Thử lại");
        await retry.click();
        await expect.poll(() => patches).toBe(2);
        await expect(retry).toHaveCount(0);
      }
      expect(errors).toEqual([]);
      console.log(width, role, "OK");
      await page.close();
    }
} finally {
  await browser.close();
}
