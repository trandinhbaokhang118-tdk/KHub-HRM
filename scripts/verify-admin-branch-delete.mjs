import { createRequire } from "node:module";
const { chromium, expect } = createRequire(new URL("../frontend/package.json", import.meta.url))("@playwright/test");
const base = process.argv[2] || "http://127.0.0.1:5173";
const browser = await chromium.launch({ channel: "msedge" });
try {
  for (const width of [390, 1440]) {
    const page = await browser.newPage({ viewport: { width, height: 900 }, serviceWorkers: "block" });
    const errors = [];
    page.on("pageerror", e => {
      console.error(e.message);
      errors.push(e.message);
    });
    const branch = { id: "b", name: "Cơ sở chính", address: "Địa chỉ mẫu", owner_name: "Chủ cơ sở", active: true, version: 1 };
    const branches = [branch, { ...branch, id: "old", name: "Cơ sở cũ", active: false, version: 4 }];
    const writes = [];
    await page.route("**/api/**", async route => {
      const req = route.request();
      const path = new URL(req.url()).pathname.replace("/api/v1", "");
      if (req.method() === "DELETE") {
        writes.push([path, req.postDataJSON()]);
        branches.pop();
        return route.fulfill({ json: { ok: true, version: 5 } });
      }
      const data = {
        "/auth/refresh": { access_token: "fixture" },
        "/me": { id: "admin", name: "Admin", role: "admin", mfa_enabled: true, mfa_verified: true, branch },
        "/branches": branches,
        "/organizations": { items: [], total: 0 },
        "/admin/overview": { accounts: [], generated_at: new Date().toISOString() },
      }[path];
      return route.fulfill({ status: data ? 200 : 404, json: data ?? {} });
    });
    await page.goto(base + "/app", { waitUntil: "domcontentloaded" });
    if (width < 800) await page.getByRole("button", { name: "Mở điều hướng", exact: true }).click();
    const nav = page.getByRole("navigation", { name: "Quản trị nền tảng" });
    const group = nav.getByRole("button", { name: "Thương hiệu & cơ sở" });
    if (await group.getAttribute("aria-expanded") !== "true") await group.click();
    await nav.getByRole("button", { name: "Cơ sở", exact: true }).click();
    const remove = page.getByRole("button", { name: "Xóa cơ sở", exact: true });
    await expect(remove).toHaveCount(1);
    await expect(page.getByRole("row").filter({ has: remove })).toContainText("Cơ sở cũ");
    await remove.click();
    await page.keyboard.press("Escape");
    await expect(page.getByRole("dialog")).toHaveCount(0);
    expect(writes).toEqual([]);
    await remove.click();
    const reason = "Dừng hoạt động lâu dài";
    await page.getByLabel("Lý do xóa cơ sở").fill(reason);
    await page.getByRole("button", { name: "Xác nhận xóa cơ sở" }).click();
    await expect(remove).toHaveCount(0);
    await expect(page.locator(".ac-table tbody")).toContainText("Cơ sở chính");
    await expect(page.locator(".ac-table tbody")).not.toContainText("Cơ sở cũ");
    expect(writes).toEqual([["/admin/branches/old", { version: 4, reason }]]);
    expect(errors).toEqual([]);
    console.log(width, "PASS");
    await page.close();
  }
} finally {
  await browser.close();
}
