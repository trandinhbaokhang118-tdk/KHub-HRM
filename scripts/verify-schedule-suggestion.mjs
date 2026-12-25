import { createRequire } from "node:module";
const require = createRequire(
  new URL("../frontend/package.json", import.meta.url),
);
const { chromium, expect } = require("@playwright/test");
const browser = await chromium.launch({ channel: "msedge", headless: true });

try {
  for (const width of [1440, 360]) {
    const page = await browser.newPage({
      viewport: { width, height: 720 },
      reducedMotion: "reduce",
      serviceWorkers: "block",
    });
    let version = 1, single = false;
    let hold = false, release;
    const branchRevision = 1,
      state = "draft";
    const writes = [],
      errors = [],
      employeePages = [];
    page.on("pageerror", (error) => errors.push(error.message));
    await page.route("**/api/**", async (route) => {
      const request = route.request(),
        u = new URL(request.url()),
        p = u.pathname.replace("/api/v1", ""),
        method = request.method();
      const branch = {
        id: "branch",
        name: "Cơ sở kiểm thử",
        active: true,
        revision: branchRevision,
        daily_minutes: 480,
        rest_minutes: 480,
      };
      const schedule = () => ({
        id: "schedule",
        period_id: "week",
        revision: 1,
        version,
        input_revision: branchRevision,
        state,
        assignments: [],
      });
      let body = [];
      if (p === "/auth/refresh") body = { access_token: "fixture" };
      else if (p === "/me")
        body = {
          id: "owner",
          name: "Chủ kiểm thử",
          role: "owner",
          can_manage_branch: true,
          employee_id: null,
          branch,
          mfa_enabled: true,
          mfa_verified: true,
        };
      else if (p === "/branches") body = [branch];
      else if (p === "/periods")
        body = [
          {
            id: "week",
            start_at: "2030-01-06T17:00:00Z",
            end_at: "2030-01-13T17:00:00Z",
            deadline: "2030-01-05T17:00:00Z",
            registration_open: true,
          },
        ];
      else if (p === "/periods/week/shifts")
        body = [
          {
            id: "shift",
            period_id: "week",
            label: "Ca sáng kiểm thử",
            version: 1,
            start_at: "2030-01-07T01:00:00Z",
            end_at: "2030-01-07T05:00:00Z",
            requirements: [
              { id: "requirement", label: "Phục vụ", headcount: 1, skills: {} },
            ],
          },
        ];
      else if (p === "/periods/week/schedules") {
        body = [schedule()];
      } else if (p === "/employees") {
        const next = u.searchParams.get("page") === "2";
        employeePages.push(next ? 2 : 1);
        body = {
          items: next
            ? [
                {
                  id: "e101",
                  code: "E101",
                  name: "Nhân viên 101",
                  active: true,
                  skills: [],
                },
              ]
            : Array.from({ length: 100 }, (_, i) => ({
                id: `e${i}`,
                code: `E${i}`,
                name: `Nhân viên ${i}`,
                active: true,
                skills: [],
              })),
          total: 101,
        };
      } else if (p === "/recommendations") {
        if (hold) await new Promise(resolve => { release = resolve; });
        body = {
          mode: "fallback",
          message: "Gợi ý kiểm thử",
          candidates: (single ? [4] : [101, ...Array.from({length: 15}, (_, i) => i)]).map((i) => ({
            candidate_id: "e" + i,
            name: "Nhân viên " + i,
            allocated_minutes: 0,
            rule_score: 95,
            explanation: "Đủ điều kiện",
          })),
        };
      } else if (p === "/schedules/schedule/assignments" && method === "POST") {
        writes.push(request.postDataJSON());
        version++;
        body = schedule();
      }
      await route.fulfill({ json: body });
    });
    await page.goto(
      (process.env.BASE_URL || "http://localhost:53538") + "/schedule",
    );
    const slot = page.locator(".sw-shift.is-short button").first();
    await slot.click({ timeout: 12000 });
    const dialog = page.getByRole("dialog").last();
    const field = dialog.locator("select[name=employee]");
    await expect(dialog).not.toContainText("backend sẽ kiểm tra");
    await dialog.getByRole("button", { name: "Gợi ý nhân viên" }).click();
    await dialog
      .getByRole("button", { name: "Chọn Nhân viên 101" })
      .click({ timeout: 8000 });
    const confirm = dialog.getByRole("button", { name: "Phân công thủ công" });
    await expect(confirm).toBeInViewport({ ratio: 1 });
    await expect(confirm).toBeEnabled();
    await expect(field).toHaveValue("e101");
    await expect(field.locator("option:checked")).toHaveText(
      "Nhân viên 101 · E101",
    );
    await dialog.getByText("Nhân viên 4", { exact: true }).first().click();
    await expect(field).toHaveValue("e4");
    expect(writes).toEqual([]);
    await dialog.locator("input[name=locked]").check();
    await dialog.getByRole("button", { name: "Phân công thủ công" }).click();
    await expect.poll(() => writes.length).toBe(1);
    expect(writes[0]).toMatchObject({
      employee_id: "e4",
      locked: true,
      requirement_id: "requirement",
    });
    await expect(field).toHaveValue("");
    single = true;
    await dialog.getByRole("button", { name: "Gợi ý nhân viên" }).click();
    await expect(field).toHaveValue("e4");
    await expect(confirm).toBeInViewport({ ratio: 1 });
    expect(writes).toHaveLength(1);
    hold = true;
    const suggest = dialog.getByRole("button", { name: "Gợi ý nhân viên" });
    await suggest.click();
    await expect.poll(() => typeof release).toBe("function");
    await page.keyboard.press("Escape");
    await slot.click();
    release();
    await expect(suggest).toBeEnabled();
    await expect(field).toHaveValue("");
    await expect(dialog.locator(".candidate-choice")).toHaveCount(0);
    expect(employeePages).toContain(2);
    expect(errors).toEqual([]);
    console.log(width, "OK");
    await page.close();
  }
} finally {
  await browser.close();
}
