import {
  chromium,
  webkit,
  expect,
} from "../frontend/node_modules/@playwright/test/index.mjs";
const base = process.env.BASE_URL || "http://localhost:5173";
const task = {
  id: "a",
  name: "Nhân viên kiểm thử",
  employee_id: "e",
  status: "assigned",
  priority: "high",
  due_at: "2026-12-24T07:00:00Z",
  title: "Kiểm tra kho nguyên liệu",
  checklist: [],
};
for (const engine of [webkit, chromium]) {
  const browser = await engine.launch(
    engine === chromium ? { channel: "msedge" } : {},
  );
  try {
    const page = await browser.newPage({
      viewport: { width: 390, height: 844 },
      isMobile: true,
      hasTouch: true,
      locale: "vi-VN",
      serviceWorkers: "block",
    });
    const branch = {
      id: "b",
      name: "Chi nhánh kiểm thử",
      revision: 1,
      active: true,
    };
    let rows = [
      task,
      { ...task, id: "b", title: "A".repeat(100), name: "B".repeat(80) },
    ];
    await page.route("**/api/**", (route) => {
      const path = new URL(route.request().url()).pathname.replace(
        "/api/v1",
        "",
      );
      const data = {
        "/auth/refresh": { access_token: "fixture" },
        "/me": {
          id: "o",
          name: "Test",
          role: "owner",
          can_manage_branch: true,
          permissions: ["tasks.read", "tasks.write"],
          branch,
          mfa_enabled: true,
          mfa_verified: true,
        },
        "/staff-tasks": { items: rows, total: rows.length },
        "/branches": [branch],
        "/approvals": { items: [], total: 0, counts: {}, category_counts: {} },
      };
      return route.fulfill({ json: data[path] ?? [] });
    });
    await page.goto(base + "/tasks");
    const panel = page.locator(".task-directory");
    await expect(panel.getByRole("button", { name: task.title })).toBeVisible({
      timeout: 15000,
    });
    const report = async (view) => {
      const res = await panel.evaluate((el) => {
        const overflow = [
          document.documentElement,
          document.body,
          ...el.querySelectorAll("*"),
        ]
          .filter(
            (e) =>
              !e.closest("thead") &&
              e.clientWidth &&
              e.scrollWidth > e.clientWidth + 1 &&
              !e.matches("input,select,.sr-only"),
          )
          .map((e) => [
            e.className || e.nodeName,
            e.scrollWidth - e.clientWidth,
          ]);
        const dates = [...el.querySelectorAll("input[type=date]")].map((e) =>
          e.getBoundingClientRect(),
        );
        const overlap =
          dates[0].right > dates[1].left && dates[0].bottom > dates[1].top;
        window.scrollTo(400, 0);
        return { width: innerWidth, overflow, overlap, x: scrollX };
      });
      console.log(engine.name(), view, JSON.stringify(res));
      if (process.env.SHOTS && res.width === 390 && engine === webkit)
        await page.screenshot({
          path: process.env.SHOTS + "-" + view + ".png",
        });
      expect(res.overflow).toEqual([]);
      expect(res.overlap).toBe(false);
      expect(res.x).toBe(0);
    };
    for (const width of [390, 320, 375, 430, 700]) {
      await page.setViewportSize({ width, height: 844 });
      for (const [view, name] of [
        ["table", "Dạng bảng"],
        ["columns", "Dạng cột"],
        ["list", "Dạng danh sách"],
      ]) {
        await panel.getByRole("button", { name, exact: true }).click();
        await report(view);
      }
    }
    await page.setViewportSize({ width: 320, height: 740 });
    await panel.getByRole("button", { name: "Dạng bảng" }).click();
    await panel
      .getByRole("button", { name: "Bộ lọc công việc mở rộng" })
      .click();
    await report("advanced");
    await panel.getByRole("button", { name: "Giao việc nhanh" }).click();
    const menu = await panel.locator(".td-quick-menu").boundingBox();
    expect(menu.x).toBeGreaterThanOrEqual(0);
    expect(menu.x + menu.width).toBeLessThanOrEqual(320);
    await page.evaluate(() =>
      window.scrollTo({ top: 300, left: 200, behavior: "instant" }),
    );
    expect(await page.evaluate(() => window.scrollY)).toBeGreaterThan(0);
    expect(await page.evaluate(() => window.scrollX)).toBe(0);
    rows = [];
    await page.reload();
    await expect(panel.locator(".td-empty")).toBeVisible();
    await report("empty");
    await page.setViewportSize({ width: 1440, height: 1000 });
    await expect(panel.locator(".td-table-scroll thead")).toBeVisible();
    await expect(panel.locator("table")).toHaveCSS("display", "table");
    console.log(engine.name(), "desktop table OK");
  } finally {
    await browser.close();
  }
}
