import { createRequire } from "node:module";
import fs from "node:fs/promises";
const require = createRequire(
  new URL("../frontend/package.json", import.meta.url),
);
const { chromium, expect } = require("@playwright/test");
const dir = "docs/verification/mobile-account-2026-11-30";
await fs.mkdir(dir, { recursive: true });
const browser = await chromium.launch({ channel: "msedge", headless: true });
const results = [];
try {
  for (const width of [360, 390, 1440]) {
    const page = await browser.newPage({
      viewport: { width, height: width === 360 ? 640 : 844 },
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
      else if (p === "/mobile/requests" && r.method() === "POST") {
        body = { id: "feedback" };
      } else if (p === "/payroll/deliveries") body = [];
      if (r.method() === "POST" && !p.startsWith("/auth/")) writes.push(p);
      await route.fulfill({ status, json: body });
    });
    await page.goto("http://localhost:5173/employee/account", {
      waitUntil: "domcontentloaded",
    });
    await expect(page.locator(".ma-profile")).toContainText("Nguyễn Minh An");
    await page.getByRole("button", { name: "Chuyển tài khoản" }).click();
    await expect(page.getByRole("dialog")).toContainText("Nguyễn Minh An");
    await page
      .getByRole("dialog")
      .getByRole("button", { name: "Đóng", exact: true })
      .click();
    await page.locator(".ma-profile-open").click();
    await expect(page.getByRole("tab")).toHaveCount(3);
    await page.getByRole("tab", { name: "Công việc" }).click();
    await expect(page.getByRole("tabpanel")).toContainText("KHub Coffee");
    await page.getByRole("tab", { name: "Lịch sử" }).click();
    await expect(page.getByRole("tabpanel")).toContainText("Chưa có thay đổi");
    await page
      .getByRole("dialog")
      .getByRole("button", { name: "Đóng", exact: true })
      .click();
    await page.getByRole("button", { name: "Ngôn ngữ", exact: false }).click();
    await page.getByRole("radio", { name: "🇬🇧 English" }).click();
    expect(await page.evaluate(() => localStorage.getItem("khub-locale"))).toBe(
      "en",
    );
    await page.getByRole("button", { name: "Language", exact: false }).click();
    await page.getByRole("radio", { name: "🇻🇳 Tiếng Việt" }).click();
    expect(await page.evaluate(() => localStorage.getItem("khub-locale"))).toBe(
      "vi",
    );
    await page.getByRole("button", { name: "Giao diện", exact: true }).click();
    await page
      .getByRole("button", { name: "Kiểu dạng nổi", exact: false })
      .click();
    expect(
      await page.evaluate(() => document.documentElement.dataset.hrmNav),
    ).toBe("floating");
    await page.screenshot({
      path: `${dir}/appearance-${width}.png`,
      fullPage: true,
    });
    await page
      .getByRole("dialog")
      .getByRole("button", { name: "Đóng", exact: true })
      .click();
    await page
      .getByRole("button", { name: "Đóng góp ý kiến, báo lỗi", exact: true })
      .click();
    await page.getByRole("button", { name: "Báo lỗi", exact: true }).click();
    await page
      .getByLabel("Mô tả *", { exact: true })
      .fill("Mô tả lỗi kiểm thử, không chứa dữ liệu thật.");
    await page.getByRole("button", { name: "Gửi", exact: true }).click();
    await expect(page.getByRole("status")).toContainText("Đã gửi thành công");
    await page
      .getByRole("dialog")
      .getByRole("button", { name: "Đóng", exact: true })
      .last()
      .click();
    expect(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth,
      ),
    ).toBe(true);
    expect(errors).toEqual([]);
    results.push({
      width,
      localeSynced: true,
      appearance: true,
      feedback: true,
      threeAccountPages: true,
      switchAccountControl: true,
      errors,
    });
    await page.close();
  }
} finally {
  await browser.close();
}
await fs.writeFile(`${dir}/results.json`, JSON.stringify(results, null, 2));
console.log(JSON.stringify(results));
