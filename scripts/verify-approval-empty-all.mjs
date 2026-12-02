import { createRequire } from "node:module";
import fs from "node:fs/promises";
const require = createRequire(
  new URL("../frontend/package.json", import.meta.url),
);
const { chromium, expect } = require("@playwright/test");
const dir = "docs/verification/approval-empty-all-2026-12-02";
await fs.mkdir(dir, { recursive: true });
const b = await chromium.launch({ channel: "msedge", headless: true });
const results = [];
try {
  for (const width of [1440, 1024]) {
    const p = await b.newPage({
      viewport: { width, height: 900 },
      reducedMotion: "reduce",
    });
    const errors = [];
    p.on("pageerror", (e) => errors.push(e.message));
    const branch = { id: "b", name: "Chi nhánh kiểm thử", active: true };
    await p.route("**/api/**", (r) => {
      const path = new URL(r.request().url()).pathname;
      let body = [];
      if (path.endsWith("/auth/refresh")) body = { access_token: "fixture" };
      else if (path.endsWith("/me"))
        body = {
          id: "u",
          role: "owner",
          name: "Chủ cơ sở",
          can_manage_branch: true,
          mfa_enabled: true,
          mfa_verified: true,
          branch,
        };
      else if (path.endsWith("/branches")) body = [branch];
      else if (path.endsWith("/approvals"))
        body = {
          items: [],
          total: 0,
          counts: {},
          category_counts: {},
          page: 1,
          page_size: 20,
        };
      return r.fulfill({ json: body });
    });
    await p.goto("http://127.0.0.1:5173/approvals?category=cover");
    await expect(
      p.locator(".approval-categories > button").first(),
    ).toBeVisible({ timeout: 60000 });
    const buttons = p.locator(".approval-categories > button");
    const count = await buttons.count();
    for (let i = 0; i < count; i++) {
      await buttons.nth(i).click();
      await expect(p.locator(".approval-table-scroll thead")).toBeVisible();
      await expect(p.locator(".approval-empty")).toHaveText("Chưa có dữ liệu");
      await expect.poll(async () => p.locator(".approval-table-scroll").evaluate(el => {
        const pinned = el.querySelector(".approval-employee-sticky");
        el.scrollLeft = 0;
        const before = pinned.getBoundingClientRect().x;
        el.scrollLeft = el.scrollWidth;
        return Math.abs(before - pinned.getBoundingClientRect().x);
      })).toBeLessThanOrEqual(1);
      await expect(p.locator(".approval-empty")).toHaveText("Chưa có dữ liệu");
      await expect(p.locator(".approval-pagination")).toBeVisible();
      await expect(p.locator(".approval-unavailable")).toHaveCount(0);
      await expect(
        p.getByRole("button", { name: "Lọc", exact: true }),
      ).toBeEnabled();
    }
    await p.screenshot({ path: `${dir}/empty-${width}.png`, fullPage: true });
    expect(errors).toEqual([]);
    results.push({
      width,
      categories: count,
      tableAndPagination: true,
      pageErrors: errors,
    });
    await p.close();
  }
} finally {
  await b.close();
}
await fs.writeFile(`${dir}/results.json`, JSON.stringify(results, null, 2));
console.log(results);
