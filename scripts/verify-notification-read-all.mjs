import { createRequire } from "node:module";
import fs from "node:fs/promises";
const require = createRequire(new URL("../frontend/package.json", import.meta.url));
const { chromium, expect } = require("@playwright/test");
const dir = "docs/verification/notification-read-all-2026-12-02";
await fs.mkdir(dir, { recursive: true });
const browser = await chromium.launch({ channel: "msedge", headless: true });
const results = [];
try {
  for (const width of [1440, 1024]) {
    const page = await browser.newPage({ viewport: { width, height: 900 } });
    const errors = [];
    page.on("pageerror", e => errors.push(e.message));
    let unread = true, fail = false, writes = 0;
    await page.route("**/api/**", async route => {
      const request = route.request();
      const path = new URL(request.url()).pathname.replace("/api/v1", "");
      let body = [], status = 200;
      if (path === "/auth/refresh") body = { access_token: "fixture" };
      else if (path === "/me") body = { id: "owner", name: "Owner", role: "owner", can_manage_branch: true, mfa_enabled: true, mfa_verified: true, branch: { id: "branch", name: "KHub", revision: 1 } };
      else if (path === "/approvals") body = { items: [], total: 2, counts: { attendance: 1, profile: 1 }, category_counts: { attendance: 1, profile: 1 } };
      else if (path === "/notifications") body = [{ id: "notice", message: "Thông báo kiểm thử", created_at: "2026-12-02T01:00:00Z", read: !unread }];
      else if (path === "/notifications/read-all") {
        expect(request.method()).toBe("PATCH");
        writes++;
        if (fail) { status = 503; body = { message: "Không lưu được trạng thái đã đọc" }; }
        else { body = { ok: true, updated: unread ? 1 : 0 }; unread = false; }
      } else if (request.method() !== "GET") throw new Error("Unexpected mutation: " + path);
      await route.fulfill({ status, json: body });
    });
    await page.goto("http://localhost:5173/catalog/branches");
    await page.getByRole("button", { name: "Thông báo", exact: true }).click();
    const panel = page.locator(".notification-popover");
    const all = panel.getByRole("button", { name: "Đánh dấu tất cả đã đọc", exact: true });
    await expect(page.locator(".notice-button > i")).toHaveCount(1);
    await all.click();
    await expect(panel.getByRole("status")).toHaveText("Đã đánh dấu tất cả thông báo là đã đọc.");
    await expect(page.locator(".notice-button > i")).toHaveCount(0);
    await all.click();
    await expect(panel.getByRole("status")).toHaveText("Không có thông báo chưa đọc.");
    await panel.getByRole("button", { name: "Yêu cầu nhân viên", exact: true }).click();
    await expect(panel.getByRole("link", { name: /Duyệt chấm công/ })).toBeVisible();
    await expect(panel.getByRole("link", { name: /Cập nhật hồ sơ/ })).toBeVisible();
    fail = true;
    await all.click();
    await expect(panel.getByRole("alert")).toContainText("Không lưu được trạng thái đã đọc");
    await expect(all).toBeEnabled();
    expect(writes).toBe(3);
    expect(errors).toEqual([]);
    await page.screenshot({ path: `${dir}/web-${width}.png` });
    results.push({ width, markAll: true, zeroUnreadFeedback: true, pendingRequestsPreserved: true, errorAndRetry: true, writes, errors });
    await page.close();
  }
} finally { await browser.close(); }
await fs.writeFile(`${dir}/results.json`, JSON.stringify({ scope: "API fixtures; no real account or approval writes", results }, null, 2));
console.log(JSON.stringify(results));
