import { createRequire } from "node:module";
import fs from "node:fs/promises";
const require = createRequire(
  new URL("../frontend/package.json", import.meta.url),
);
const { chromium, expect } = require("@playwright/test");
const output = ".run/ui-consistency";
await fs.mkdir(output, { recursive: true });
const browser = await chromium.launch({ channel: "msedge", headless: true });
const results = [];
try {
  for (const width of [1440, 390]) {
    const page = await browser.newPage({ viewport: { width, height: 844 } });
    const errors = [];
    page.on("pageerror", (e) => errors.push(e.message));
    let incidentFailed = true;
    let employeeFailed = true;
    let incidentItems = [];
    let fund = {
      data: {
        scope: "branch",
        branch_ids: ["b"],
        cycle: "weekly",
        month: null,
        amount_vnd: 1000,
        note: "",
      },
      version: 1,
    };
    await page.route("**/api/**", async (route) => {
      const path = new URL(route.request().url()).pathname.replace(
        "/api/v1",
        "",
      );
      let body = [];
      if (path === "/auth/refresh") body = { access_token: "fixture" };
      if (path === "/me")
        body = {
          id: "owner",
          name: "Test Account",
          role: "owner",
          can_manage_branch: true,
          employee_id: null,
          mfa_enabled: true,
          mfa_verified: true,
          branch: { id: "b", name: "Test Branch", revision: 1 },
        };
      if (path === "/branches")
        body = [
          { id: "b", name: "Test Branch", active: true, wifi_configured: true },
          { id: "b2", name: "Branch Two", active: true, wifi_configured: true },
        ];
      if (path === "/approvals")
        body = { items: [], total: 0, counts: {}, category_counts: {} };
      if (path === "/incidents") {
        if (incidentFailed)
          return route.fulfill({
            status: 503,
            json: { detail: "Không thể tải sự cố" },
          });
        body = { items: incidentItems, total: incidentItems.length ? 21 : 0 };
      }
      if (path === "/employees") {
        if (employeeFailed)
          return route.fulfill({
            status: 503,
            json: { detail: "Không thể tải nhân viên" },
          });
        body = { items: [], total: 0 };
      }
      if (path === "/payroll-policies/fund/configuration") {
        if (route.request().method() === "PUT")
          fund = {
            data: { ...route.request().postDataJSON() },
            version: fund.version + 1,
          };
        body = fund;
      }
      if (path.endsWith("/attendance-setup"))
        body = {
          branch_id: "b",
          version: 1,
          wifi_ssid: "Staff",
          wifi_bssid: "02:00:00:00:00:01",
          automatic_checkin_enabled: false,
        };
      if (path === "/hr-reports/personnel")
        body = {
          availability: "available",
          month: "2026-12",
          source: "Fixture",
          notes: [],
          totals: {},
          columns: [{ key: "name", label: "Nhân viên" }],
          items: [{ name: "Alice" }, { name: "Bob" }],
        };
      await route.fulfill({ json: body });
    });
    await page.goto("http://127.0.0.1:5173/incidents");
    await expect(
      page.getByRole("button", { name: "Thử lại", exact: true }),
    ).toBeVisible({ timeout: 60000 });
    incidentFailed = false;
    await page.getByRole("button", { name: "Thử lại", exact: true }).click();
    await expect(page.getByRole("columnheader")).toHaveCount(4);
    await page
      .getByRole("button", { name: "Ghi nhận sự cố", exact: true })
      .click();
    const dialog = page.getByRole("dialog");
    await expect(
      dialog.getByRole("button", { name: "Thử lại", exact: true }),
    ).toBeVisible();
    employeeFailed = false;
    await dialog.getByRole("button", { name: "Thử lại", exact: true }).click();
    await expect(dialog.getByLabel("Nhân viên", { exact: true })).toBeVisible();
    await dialog.getByRole("button", { name: "Đóng", exact: true }).click();
    await expect(
      page.getByRole("button", { name: "Trang sau", exact: true }),
    ).toBeDisabled();
    const paginationBorder = await page
      .locator(".page-navigation")
      .evaluate((el) => getComputedStyle(el).borderTopStyle);
    expect(paginationBorder).toBe("solid");
    incidentItems = [
      {
        id: "i1",
        employee_id: "e1",
        name: "Alice",
        title: "Sự cố mẫu",
        description: "Mô tả đối chiếu",
        status: "reported",
        version: 1,
        estimated_vnd: 1000,
        verified_vnd: 0,
        agreed_vnd: 0,
        collected_vnd: 0,
        history: [],
        receipts: [],
      },
    ];
    await page.reload();
    await expect(
      page.getByRole("cell", { name: "Sự cố mẫu", exact: true }),
    ).toBeVisible();
    await page
      .getByRole("button", { name: "Yêu cầu giải trình", exact: true })
      .click();
    await expect(
      page.getByRole("dialog", { name: "Yêu cầu giải trình" }),
    ).toBeVisible();
    await page
      .getByRole("dialog")
      .getByRole("button", { name: "Đóng", exact: true })
      .click();
    await page.getByRole("button", { name: "Trang cuối", exact: true }).click();
    await expect(page.locator(".page-navigation")).toContainText("2 / 2");
    await page.getByRole("button", { name: "Trang đầu", exact: true }).click();
    await expect(page.locator(".page-navigation")).toContainText("1 / 2");
    await page.screenshot({ path: `${output}/incidents-${width}.png` });
    await page.goto("http://127.0.0.1:5173/reports/personnel");
    await expect(
      page.getByRole("cell", { name: "Bob", exact: true }),
    ).toBeVisible();
    await page.getByPlaceholder("Tên, bộ phận hoặc nội dung…").fill("Alice");
    await expect(
      page.getByRole("cell", { name: "Bob", exact: true }),
    ).toBeVisible();
    await page.getByRole("button", { name: "Lọc", exact: true }).click();
    await expect(
      page.getByRole("cell", { name: "Bob", exact: true }),
    ).toHaveCount(0);
    await expect(
      page.getByRole("button", {
        name: "Xuất CSV kết quả đã lọc",
        exact: true,
      }),
    ).toBeVisible();
    await page.goto("http://127.0.0.1:5173/payroll-config/budget");
    const editor = page.locator(".payroll-fund-page");
    await editor.getByLabel("Số tiền", { exact: true }).fill("2000");
    await editor.getByRole("link", { name: "Quay lại", exact: true }).click();
    await expect(page.getByRole("dialog")).toBeVisible();
    await page
      .getByRole("button", { name: "Tiếp tục chỉnh sửa", exact: true })
      .click();
    await expect(editor.getByLabel("Số tiền", { exact: true })).toHaveValue(
      "2000",
    );
    await editor.getByRole("button", { name: "Lưu", exact: true }).click();
    await expect(
      page.getByText("Đã lưu cấu hình quỹ lương.", { exact: true }),
    ).toBeVisible();
    await expect(page).toHaveURL(/payroll-config\/budget$/);
    await expect(editor.getByLabel("Số tiền", { exact: true })).toHaveValue(
      "2000",
    );
    await editor.getByLabel("Ghi chú", { exact: true }).fill("Draft");
    await editor.getByRole("link", { name: "Quay lại", exact: true }).click();
    await page
      .getByRole("button", { name: "Bỏ thay đổi và tiếp tục", exact: true })
      .click();
    await expect(page).toHaveURL(/\/app$/);
    await page.goto("http://127.0.0.1:5173/settings/wifi");
    if (width === 390) {
      await page
        .getByRole("button", { name: "Hướng dẫn WiFi", exact: true })
        .click();
      await expect(
        page.getByRole("dialog", { name: "Hướng dẫn WiFi" }),
      ).toBeVisible();
      await page.getByRole("button", { name: "Đã hiểu", exact: true }).click();
    }
    await page
      .getByLabel("Tên WiFi", { exact: false })
      .first()
      .fill("Draft WiFi");
    await page
      .getByLabel("Chi nhánh cấu hình WiFi", { exact: true })
      .selectOption("b2");
    await expect(
      page.getByRole("dialog", { name: "Xác nhận thao tác" }),
    ).toBeVisible();
    await page
      .getByRole("button", { name: "Tiếp tục chỉnh sửa", exact: true })
      .click();
    await expect(
      page.getByLabel("Chi nhánh cấu hình WiFi", { exact: true }),
    ).toHaveValue("b");
    await page.screenshot({ path: `${output}/wifi-${width}.png` });
    expect(errors).toEqual([]);
    results.push({ width, errors, passed: true });
    await page.close();
  }
} finally {
  await fs.writeFile(
    `${output}/results.json`,
    JSON.stringify(results, null, 2),
  );
  await browser.close();
}
console.log(JSON.stringify(results));
