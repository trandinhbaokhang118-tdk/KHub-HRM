import { createRequire } from "node:module";
const { chromium, expect } = createRequire(
  new URL("../frontend/package.json", import.meta.url),
)("@playwright/test");
const browser = await chromium.launch({ channel: "msedge" });
const branch = { id: "b", name: "Demo", active: true };
const periods = [
  { id: "next", start_at: "2026-12-28T00:00:00+07:00" },
  { id: "current", start_at: "2026-12-21T00:00:00+07:00" },
];
try {
  for (const width of [1366, 390]) {
    const page = await browser.newPage({ viewport: { width, height: 900 } });
    const errors = [];
    page.on("pageerror", (e) => errors.push(e.message));
    await page.clock.setFixedTime(new Date("2026-12-25T08:00:00+07:00"));
    let published = false;
    await page.route("**/api/**", (route) => {
      const req = route.request(),
        u = new URL(req.url()),
        p = u.pathname.replace("/api/v1", "");
      let body = [];
      if (p === "/auth/refresh") body = { access_token: "fixture" };
      if (p === "/branches") body = [branch];
      if (p === "/me")
        body = {
          id: "staff",
          employee_id: "emp",
          name: "Test",
          permissions: [],
          role: "employee",
          can_manage_branch: false,
          branch,
        };
      if (p === "/periods") body = periods;
      if (p === "/me/schedule") {
        const id = u.searchParams.get("pid");
        const day = id === "next" ? "2027-01-01" : "2026-12-25";
        if (id === "current" || published)
          body = [
            {
              assignment_id: id,
              requirement_id: "r",
              shift: {
                id,
                label: "Ca " + id,
                start_at: day + "T08:00:00+07:00",
                end_at: day + "T11:00:00+07:00",
                requirements: [],
              },
              teammates: [],
            },
          ];
      }
      return route.fulfill({ json: body });
    });
    await page.goto(
      (process.env.BASE_URL || "http://localhost:53537") + "/my-schedule",
    );
    const label = (id) =>
      page
        .locator(".shift-calendar-card h3")
        .filter({ hasText: "Ca " + id })
        .first();
    await expect(label("current")).toBeVisible({ timeout: 15000 });
    const nav = page.locator(".personal-date-nav");
    if (width > 700) {
      await nav.locator("input").fill("2027-01-01");
      await expect(nav.locator("input")).toHaveValue("2027-01-01");
    } else
      await page.locator(".mobile-week-controls .week-card").last().click();
    await expect(label("current")).toHaveCount(0);
    await expect(page.locator(".shift-calendar-title")).toContainText(
      /28[-/]12/,
    );
    published = true;
    await expect(label("next")).toBeVisible({ timeout: 22000 });
    if (width > 700) {
      await expect(page.locator(".is-selected-date")).toContainText("Ca next");
      await nav.getByLabel("Tuần sau").click();
      await expect(label("next")).toHaveCount(0);
      await nav.getByText("Hôm nay").click();
    } else
      await page.locator(".mobile-week-controls .week-card").first().click();
    await expect(label("current")).toBeVisible();
    expect(errors).toEqual([]);
    console.log(width, "current, next, publication refresh, return OK");
    await page.close();
  }
} finally {
  await browser.close();
}
