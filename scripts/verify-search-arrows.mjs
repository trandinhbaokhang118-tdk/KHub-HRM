import { createRequire } from "node:module";
const { chromium, expect } = createRequire(
  new URL("../frontend/package.json", import.meta.url),
)("@playwright/test");
const browser = await chromium.launch({ channel: "msedge", headless: true });
try {
  for (const width of [1440, 390]) {
    const page = await browser.newPage({
      viewport: { width, height: 800 },
      reducedMotion: "reduce",
    });
    const branch = { id: "b", name: "Coffee", active: true };
    await page.route("**/api/**", (route) =>
      route.fulfill({
        json:
          {
            "/auth/refresh": { access_token: "fixture" },
            "/me": {
              id: "o",
              name: "Owner",
              role: "owner",
              can_manage_branch: true,
              mfa_enabled: true,
              mfa_verified: true,
              branch,
            },
            "/brand/referrals": {
              code: "ABC123",
              branch: branch.name,
              items: [],
            },
            "/branches": [branch],
            "/notifications/unread-count": 0,
          }[new URL(route.request().url()).pathname.replace("/api/v1", "")] ??
          [],
      }),
    );
    const errors = [];
    page.on("pageerror", (e) => errors.push(e.message));
    await page.goto(
      process.argv[2] || "http://localhost:5173/referral/overview",
      { waitUntil: "domcontentloaded", timeout: 90000 },
    );
    await page.locator(".owner-shell").waitFor({ timeout: 90000 });
    await page.keyboard.press("Control+k");
    const field = page.getByLabel("Tìm chức năng", { exact: true });
    const rows = page.locator(".function-search-results > button");
    const selected = page.locator(
      ".function-search-results > button.is-selected",
    );
    const check = async (index) => {
      await expect(selected).toHaveAttribute("data-index", String(index), {
        timeout: 1500,
      });
      await expect(field).toBeFocused();
    };
    await field.fill("nhân");
    await expect(rows.nth(1)).toBeVisible();
    await rows.nth(1).focus();
    await page.keyboard.press("ArrowUp");
    await check(0);
    const count = await rows.count();
    await page.keyboard.press("ArrowUp");
    await check(count - 1);
    await page.keyboard.press("ArrowDown");
    await check(0);
    await field.fill("");
    await rows.nth(2).hover({ timeout: 5000 });
    await expect(selected).toHaveAttribute("data-index", "2");
    for (let i = 3; i < Math.min(15, await rows.count()); i++) {
      await page.keyboard.press("ArrowDown");
      await page.waitForTimeout(60);
      await check(i);
    }
    await field.fill("nhân");
    await page.keyboard.press("ArrowDown");
    await check(1);
    await page.keyboard.press("ArrowUp");
    await check(0);
    await page.keyboard.type("x");
    await expect(field).toHaveValue("nhânx");
    await page.keyboard.press("Escape");
    await expect(field).toHaveCount(0);
    await page.keyboard.press("Control+k");
    await field.fill("bao mat");
    await page.keyboard.press("Enter");
    await expect(page).toHaveURL(/account\/security$/);
    expect(errors).toEqual([]);
    console.log(width, "OK", count);
    await page.close();
  }
} finally {
  await browser.close();
}
