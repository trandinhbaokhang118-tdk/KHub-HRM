import { createRequire } from "node:module";
import fs from "node:fs/promises";
const require = createRequire(
  new URL("../frontend/package.json", import.meta.url),
);
const { chromium, expect } = require("@playwright/test");
const dir = "docs/verification/login-floating-2026-12-01";
await fs.mkdir(dir, { recursive: true });
const b = await chromium.launch({ channel: "msedge", headless: true });
const results = [];
try {
  for (const width of [390, 360, 1440]) {
    const p = await b.newPage({
      viewport: { width, height: 844 },
      reducedMotion: "reduce",
    });
    await p.route("**/api/**", (r) =>
      r.fulfill({
        status: r.request().url().includes("/refresh") ? 401 : 200,
        json: { configured: false },
      }),
    );
    await p.goto("http://127.0.0.1:5173/login", {
      waitUntil: "domcontentloaded",
    });
    const email = p.locator("input[name=login]"),
      pass = p.locator("input[name=password]");
    await expect(email).toBeVisible({ timeout: 60000 });
    const label = email.locator("+ .portal-floating-label");
    const size = () => label.evaluate((e) => getComputedStyle(e).fontSize);
    expect(await size()).toBe("16px");
    await email.focus();
    expect(await size()).toBe("12px");
    await email.fill("demo@example.test");
    await pass.focus();
    expect(await size()).toBe("12px");
    await pass.fill("example-pass");
    await p.getByRole("button", { name: "Hiện mật khẩu", exact: true }).click();
    await expect(pass).toHaveAttribute("type", "text");
    await p.getByRole("button", { name: "Xóa mật khẩu", exact: true }).click();
    await expect(pass).toHaveValue("");
    await email.fill("");
    await p.locator("h1").click();
    expect(await size()).toBe("16px");
    expect(await email.evaluate((e) => e.getBoundingClientRect().height)).toBe(
      56,
    );
    expect(
      await p.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth,
      ),
    ).toBe(true);
    await p.screenshot({ path: `${dir}/empty-${width}.png`, fullPage: true });
    await email.fill("demo@example.test");
    await pass.fill("example-pass");
    await p.screenshot({ path: `${dir}/filled-${width}.png`, fullPage: true });
    results.push({
      width,
      floating: true,
      clear: true,
      toggle: true,
      height: 56,
      noOverflow: true,
    });
    await p.close();
  }
} finally {
  await b.close();
}
await fs.writeFile(`${dir}/results.json`, JSON.stringify(results, null, 2));
console.log(results);
