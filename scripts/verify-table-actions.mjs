import { createRequire } from "node:module";
const require = createRequire(
  new URL("../frontend/package.json", import.meta.url),
);
const { chromium, expect } = require("@playwright/test");
const browser = await chromium.launch({ channel: "msedge", headless: true });
try {
  const page = await browser.newPage({
    viewport: { width: 1440, height: 900 },
  });
  const errors = [];
  page.on("pageerror", (e) => errors.push(e.message));
  let channel = { id: "c", name: "Giới thiệu", active: true, version: 1 };
  let conflict = false;
  await page.route("**/api/**", async (route) => {
    const u = new URL(route.request().url()),
      path = u.pathname.replace("/api/v1", "");
    let body = [];
    if (path === "/auth/refresh") body = { access_token: "fixture" };
    else if (path === "/me")
      body = {
        id: "owner",
        name: "Owner",
        role: "owner",
        can_manage_branch: true,
        mfa_verified: true,
        branch: { id: "b", name: "Test branch", revision: 1 },
      };
    else if (path === "/branches")
      body = [{ id: "b", name: "Test branch", active: true }];
    else if (
      path === "/recruitment/channels/c" &&
      route.request().method() === "PUT"
    ) {
      const data = route.request().postDataJSON();
      expect(data.version).toBe(channel.version);
      if (conflict) {
        await route.fulfill({
          status: 409,
          json: { message: "Dữ liệu đã thay đổi" },
        });
        return;
      }
      channel = { ...channel, ...data, version: channel.version + 1 };
      body = channel;
    } else if (path === "/recruitment/channels") body = [channel];
    else if (path === "/employees")
      body = {
        items: [
          {
            id: "e",
            code: "NV01",
            name: "Staff",
            active: true,
            skills: [],
            position: "Staff",
            version: 1,
          },
        ],
        total: 1,
      };
    else if (path === "/recruitment/posts")
      body = {
        items: [
          {
            id: "p",
            title: "Tuyển phục vụ",
            position: "Staff",
            status: "open",
            slots: 1,
            hired: 0,
            candidate_count: 0,
            created_at: "2026-12-05T00:00:00Z",
            description: "Work",
            version: 1,
          },
        ],
        total: 1,
      };
    else if (path === "/departments")
      body = [{ id: "d", name: "Phục vụ", active: true, version: 1 }];
    else if (path.startsWith("/catalog/")) body = { items: [], total: 0 };
    else if (path === "/approvals") body = { items: [], total: 0, counts: {} };
    await route.fulfill({ json: body });
  });
  await page.goto("http://localhost:5173/recruitment/channels");
  const row = page.locator("tbody tr").first();
  await expect(row.locator("button")).toHaveCount(3);
  await page
    .getByRole("button", { name: "Xem kênh Giới thiệu", exact: true })
    .click();
  await expect(page.getByRole("dialog")).toContainText(
    "Chi tiết kênh tuyển dụng",
  );
  await page.keyboard.press("Escape");
  await page
    .getByRole("button", { name: "Lưu trữ kênh Giới thiệu", exact: true })
    .click();
  await page
    .getByRole("button", { name: "Xác nhận lưu trữ", exact: true })
    .click();
  await expect(
    page.getByRole("button", {
      name: "Kích hoạt kênh Giới thiệu",
      exact: true,
    }),
  ).toBeVisible();
  conflict = true;
  await page
    .getByRole("button", { name: "Kích hoạt kênh Giới thiệu", exact: true })
    .click();
  await page
    .getByRole("button", { name: "Kích hoạt lại", exact: true })
    .click();
  await expect(page.getByRole("dialog")).toBeVisible();
  await expect(page.getByRole("dialog")).toContainText("Dữ liệu đã thay đổi");
  await page.keyboard.press("Escape");
  conflict = false;
  await page
    .getByRole("button", { name: "Kích hoạt kênh Giới thiệu", exact: true })
    .click();
  await page
    .getByRole("button", { name: "Kích hoạt lại", exact: true })
    .click();
  await expect(
    page.getByRole("button", { name: "Lưu trữ kênh Giới thiệu", exact: true }),
  ).toBeVisible();
  await page.screenshot({ path: ".run/channel-actions-1440.png" });
  for (const width of [1440, 390]) {
    await page.setViewportSize({ width, height: 900 });
    for (const path of [
      "/recruitment/channels",
      "/recruitment/posts",
      "/employees",
      "/catalog/departments",
    ]) {
      await page.goto("http://localhost:5173" + path);
      const buttons = page.locator("table td .button--icon-only");
      await expect(buttons.first()).toBeAttached({ timeout: 30000 });
      const dims = await buttons.evaluateAll((nodes) =>
        nodes.map((el) => ({
          w: el.getBoundingClientRect().width,
          h: el.getBoundingClientRect().height,
        })),
      );
      for (const d of dims) {
        expect(d.w).toBeCloseTo(width === 390 ? 44 : 32, 1);
        expect(d.h).toBeCloseTo(width === 390 ? 44 : 32, 1);
      }
      const groups = await page
        .locator("table .row-actions, table .recruitment-row-actions")
        .evaluateAll((nodes) => nodes.map((el) => getComputedStyle(el).gap));
      for (const gap of groups) expect(gap).toBe("6px");
      console.log(path, width, JSON.stringify(dims));
    }
  }
  expect(errors).toEqual([]);
  console.log(
    "PASS channels view/archive/restore/stale conflict; shared icon dimensions on four lists 1440/390",
  );
} finally {
  await browser.close();
}
