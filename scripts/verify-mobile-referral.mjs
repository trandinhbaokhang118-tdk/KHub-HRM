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
    const errors = [];
    page.on("pageerror", (error) => errors.push(error.message));
    const branch = { id: "b", name: "KHub Coffee", active: true };
    await page.route("**/api/**", async (route) => {
      const path = new URL(route.request().url()).pathname.replace(
        "/api/v1",
        "",
      );
      let body = [];
      if (path === "/auth/refresh") body = { access_token: "fixture" };
      else if (path === "/me")
        body = {
          id: "u",
          role: "employee",
          name: "Nhân viên KHub",
          login: "employee@example.test",
          employee_id: "e",
          permissions: [],
          can_manage_branch: false,
          branch,
        };
      else if (path === "/branches") body = [branch];
      await route.fulfill({ json: body });
    });
    await page.goto("http://localhost:5173/employee/account", {
      waitUntil: "domcontentloaded",
    });
    await page
      .getByRole("button", { name: "Giới thiệu và nhận thưởng", exact: true })
      .click();
    const dialog = page.getByRole("dialog");
    await expect(
      dialog.getByRole("heading", { name: "Giới thiệu KHub" }),
    ).toBeVisible();
    await expect(dialog).toContainText(
      "Chưa ban hành chương trình thưởng giới thiệu",
    );
    await expect(dialog).toContainText("Chưa có chương trình");
    await page.evaluate(() =>
      Object.defineProperty(navigator, "clipboard", {
        configurable: true,
        value: {
          writeText: async (value) => (window.__copiedReferral = value),
        },
      }),
    );
    await dialog
      .getByRole("button", { name: "Sao chép", exact: false })
      .click();
    await expect(dialog.getByRole("status")).toContainText(
      "Đã sao chép liên kết ứng dụng",
    );
    expect(await page.evaluate(() => window.__copiedReferral)).toBe(
      "http://localhost:5173",
    );
    expect(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth,
      ),
    ).toBe(true);
    await page.screenshot({
      path: `${dir}/referral-${width}.png`,
      fullPage: true,
    });
    await dialog
      .getByRole("button", { name: /Xem tình trạng quy chế/ })
      .click();
    await expect(dialog.locator("#ma-referral-policy")).toBeVisible();
    await dialog.getByRole("button", { name: "Đóng", exact: true }).click();
    expect(errors).toEqual([]);
    results.push({
      width,
      policyCopy: true,
      copyLink: true,
      noHorizontalOverflow: true,
      errors,
    });
    await page.close();
  }
} finally {
  await browser.close();
}
await fs.writeFile(
  `${dir}/referral-results.json`,
  JSON.stringify(results, null, 2),
);
console.log(JSON.stringify(results));
