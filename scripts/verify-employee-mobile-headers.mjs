import { createRequire } from "node:module";
import fs from "node:fs/promises";
import { fileURLToPath } from "node:url";
const require = createRequire(new URL("../frontend/package.json", import.meta.url));
const { chromium, expect } = require("@playwright/test");

const base = process.env.KHUB_FRONTEND_URL || "http://127.0.0.1:5173";
const evidence = new URL("../docs/verification/employee-header-mobile-2026-11-30/", import.meta.url);
const routes = [
  "/employee",
  "/employee/messages",
  "/employee/requests",
  "/employee/request-center",
  "/account/profile",
  "/employee/history",
  "/employee/pay",
  "/employee/work",
  "/employee/account",
  "/account/security",
  "/notifications",
  "/availability",
  "/my-schedule",
  "/swaps",
  "/internal/bulletins",
  "/internal/policies",
  "/leave",
  "/tasks/mine",
  "/incidents",
  "/profiles",
  "/contracts",
  "/attendance",
  "/payroll",
  "/reports",
  "/app",
];
const browser = await chromium.launch({ channel: "msedge", headless: true });
const results = [];
try {
  const page = await browser.newPage({ viewport: { width: 390, height: 844 } });
  page.setDefaultTimeout(8000);
  page.setDefaultNavigationTimeout(45000);
  const pageErrors = [];
  page.on("pageerror", (error) => pageErrors.push(error.message));
  await page.route("**/api/**", async (route) => {
    const path = new URL(route.request().url()).pathname.replace("/api/v1", "");
    let status = 503;
    let data = { message: "API fixture không cung cấp dữ liệu trang" };
    if (path === "/auth/refresh") {
      status = 200;
      data = { access_token: "header-audit" };
    }
    if (path === "/me")
      data = {
        id: "header-audit-user",
        role: "employee",
        name: "Nhân viên kiểm tra",
        login: "employee@example.test",
        employee_id: "header-audit-employee",
        permissions: [],
        can_manage_branch: false,
        branch: { id: "header-audit-branch", name: "Cơ sở kiểm tra", active: true },
      };
    if (path === "/me") status = 200;
    if (path === "/branches") {
      status = 200;
      data = [{ id: "header-audit-branch", name: "Cơ sở kiểm tra", active: true }];
    }
    if (path === "/periods") {
      status = 200;
      data = [];
    }
    if (path === "/notifications") {
      status = 200;
      data = [];
    }
    if (path === "/me/schedule") {
      status = 200;
      data = [];
    }
    await route.fulfill({ status, json: data });
  });

  const session = await page.context().newCDPSession(page);
  const topInset = Number(process.env.KHUB_TEST_SAFE_TOP ?? 59);
  await session.send("Emulation.setSafeAreaInsetsOverride", { insets: { top: topInset } });
  await page.emulateMedia({ reducedMotion: "reduce" });
  for (const route of routes) {
    await page.goto(`${base}${route}`, { waitUntil: "domcontentloaded" });
    await page.locator(".app-shell.employee-shell").waitFor({ timeout: 20000 });
    const firstControl = page.locator(
      ".main-content :is(button, a, h1, h2):visible",
    ).first();
    await firstControl.waitFor();
    const top = await firstControl.evaluate((el) => el.getBoundingClientRect().top);
    expect(top, route + " must clear the camera").toBeGreaterThanOrEqual(topInset);
    const state = await page.evaluate(() => {
      const shell = document.querySelector(".app-shell.employee-shell");
      const element = shell?.querySelector(":scope > .employee-app-header");
      return {
        url: location.pathname,
        shell: Boolean(shell),
        header: Boolean(element),
        display: element ? getComputedStyle(element).getPropertyValue("display") : null,
        height: element ? Math.round(element.getBoundingClientRect().height) : null,
        body: document.body.innerText.slice(0, 300),
      };
    });
    expect(state.shell, `${route} should render the employee shell`).toBe(true);
    expect(state.header, `${route} should mount the shared employee header`).toBe(true);
    expect(state.display, `${route} mobile header should be hidden`).toBe("none");
    expect(state.height, `${route} mobile header should not occupy space`).toBe(0);
    results.push({ route, top, topInset, display: state.display, height: state.height, result: "hidden" });
    if (route === "/employee") {
      await fs.mkdir(evidence, { recursive: true });
      await page.screenshot({ path: fileURLToPath(new URL("employee-home-390.png", evidence)), fullPage: true });
    }
  }

  await session.send("Emulation.setSafeAreaInsetsOverride", { insets: { top: 0 } });
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto(`${base}/employee`, { waitUntil: "domcontentloaded" });
  const desktop = page.locator(".app-shell.employee-shell > .employee-app-header");
  await expect(desktop).toBeVisible();
  results.push({ route: "/employee", viewport: 1440, result: "desktop header preserved" });
  expect(pageErrors).toEqual([]);
  await fs.writeFile(new URL("results.json", evidence), JSON.stringify({ viewport: "390x844", routes: results, pageErrors }, null, 2));
  console.log(JSON.stringify({ routes: results, pageErrors }, null, 2));
} finally {
  await browser.close();
}
