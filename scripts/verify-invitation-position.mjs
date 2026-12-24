import { createRequire } from "node:module";
const require = createRequire(
  new URL("../frontend/package.json", import.meta.url),
);
const { chromium, expect } = require("@playwright/test");
const browser = await chromium.launch({ channel: "msedge", headless: true });
try {
  for (const width of [1440, 360]) {
    const page = await browser.newPage({
      viewport: { width, height: 900 },
      reducedMotion: "reduce",
    });
    const errors = [];
    page.on("pageerror", (e) => errors.push(e.message));
    let creates = 0;
    const positions =
      width === 1440 ? [{ id: "old", name: "Quản lý", active: true }] : [];
    const rows = [
      {
        id: "emp",
        code: "NV0001",
        name: "Nhân viên kiểm thử",
        email: "employee@example.test",
        phone: "0900000001",
        position: "Nhân viên",
        department_id: "dep",
        department_name: "Bộ phận Nhân viên",
        branch_id: "branch",
        branch_name: "Chi nhánh kiểm thử",
        employment_status: "permanent",
        active: true,
        has_account: false,
        skills: [],
        weekly_minutes: 2400,
        target_minutes: 1920,
        version: 1,
      },
    ];
    const branch = {
      id: "branch",
      name: "Chi nhánh kiểm thử",
      active: true,
      demo: true,
    };
    await page.context().route("**/api/**", (route) => {
      const req = route.request(),
        u = new URL(req.url()),
        p = u.pathname.replace("/api/v1", "");
      let body = [];
      if (p === "/auth/refresh") body = { access_token: "fixture" };
      else if (p === "/me")
        body = {
          id: "owner",
          role: "owner",
          name: "Chủ cơ sở",
          can_manage_branch: true,
          branch,
        };
      else if (p === "/branches") body = [branch];
      else if (p === "/employees") {
        const joined = u.searchParams.get("directory") === "true";
        expect(u.searchParams.get("has_account")).toBe(String(joined));
        const items = rows.filter((row) => row.has_account === joined);
        body = { items, total: items.length };
      } else if (p === "/departments")
        body = [{ id: "dep", name: "Bộ phận Nhân viên", active: true }];
      else if (p === "/catalog") {
        if (req.method() === "POST") {
          const d = req.postDataJSON();
          expect(d.kind).toBe("position");
          body = { id: "pos", name: d.name, active: true };
          positions.push(body);
        } else {
          const items =
            u.searchParams.get("kind") === "position" ? positions : [];
          body = { items, total: items.length };
        }
      } else if (
        p === "/employee-records/invitation" &&
        req.method() === "POST"
      ) {
        creates++;
        const d = req.postDataJSON();
        expect(d.position_id).toBe("pos");
        expect(d.personal.phone).toBe("0900000099");
        expect(d.personal.work_form).toBe("PARTTIME");
        expect(d.personal.official_salary).toBe(25000);
        expect(d.department_id).toBe("dep");
        rows.push({
          ...rows[0],
          id: "new",
          code: "NV0002",
          name: d.name,
          phone: d.personal.phone,
          email: d.personal.email,
        });
        body = {
          employee: rows.at(-1),
          invitation: "fixture-code-only-not-real",
          expires_at: new Date(Date.now() + 600000).toISOString(),
          email_delivery: { status: width === 1440 ? "queued" : "blocked" },
        };
      }
      return route.fulfill({ json: body });
    });
    const base = process.env.BASE_URL || "http://localhost:5173";
    const empty = page.locator(".employee-directory-empty");
    await page.goto(new URL("/employees", base).href);
    await expect(empty).toBeVisible();
    rows[0].has_account = true;
    await expect(page.getByText(rows[0].email, { exact: true })).toBeVisible({
      timeout: 22000,
    });
    await page.goto(new URL("/employees/invitations", base).href);
    await expect(empty).toBeVisible();
    rows[0].has_account = false;
    await page.reload();
    await expect(
      page.locator(".employee-directory-table tbody tr"),
    ).toHaveCount(1);
    await expect(
      page.getByText("Chưa xác nhận gia nhập", { exact: true }),
    ).toBeVisible();
    await page
      .getByRole("button", { name: "Thêm mới nhân viên", exact: true })
      .click();
    await page
      .getByRole("button", { name: "Thêm thủ công", exact: true })
      .click();
    await page
      .getByLabel("Họ tên ứng viên *", { exact: true })
      .fill("Nguyễn Kiểm thử");
    await page.getByLabel("Email *", { exact: true }).fill("new@example.test");
    await page
      .getByLabel("Số điện thoại *", { exact: true })
      .fill("0900000099");
    await page.getByLabel("Bộ phận *", { exact: true }).selectOption("dep");
    await page
      .getByLabel("Loại nhân viên *", { exact: true })
      .selectOption("PARTTIME");
    await page
      .getByLabel("Mức lương chính thức *", { exact: true })
      .fill("25000");
    const dialog = page.getByRole("dialog");
    await dialog
      .locator("input[type=checkbox]:not([role=switch])")
      .last()
      .check();
    const send = dialog.getByRole("button", {
      name: "Gửi lời mời",
      exact: true,
    });
    await expect(send).toBeDisabled();
    const position = dialog.locator("select[name=position_id]");
    if (width === 360) {
      await expect(position).toBeDisabled();
      await expect(dialog).toContainText("Chưa có chức vụ đang hoạt động");
    } else {
      await position.selectOption("old");
      await expect(send).toBeEnabled();
    }
    await dialog.getByRole("button", { name: "Tạo chức vụ" }).click();
    await dialog
      .getByPlaceholder("Nhập tên", { exact: true })
      .fill("Nhân viên phục vụ");
    await dialog.getByRole("button", { name: "Tạo", exact: true }).click();
    await expect(position).toHaveValue("pos");
    await expect(send).toBeEnabled();
    await expect(dialog.locator("input[name=phone]")).toHaveValue("0900000099");
    await send.click();
    await expect(page.locator(".invitation-result")).toBeVisible();
    const url = new URL("/register-employee", page.url()).href;
    const link = dialog.getByRole("link", { name: "Mở trang đăng ký" });
    await expect(link).toHaveAttribute("href", url);
    if (process.env.INVITE_SHOTS)
      await dialog.screenshot({ path: ".run/issued-" + width + ".png" });
    const popup = page.waitForEvent("popup");
    await link.click();
    const signedIn = await popup;
    await expect(signedIn.locator("input[name=invitation]")).toBeVisible({
      timeout: 15000,
    });
    await expect(signedIn).toHaveURL(url);
    await expect(signedIn.getByText("Về tài khoản hiện tại")).toBeVisible();
    await expect(
      signedIn.getByRole("link", { name: "Gia nhập công ty" }),
    ).toHaveAttribute("href", "/employee/account?view=company-join");
    await signedIn.close();
    await expect(dialog).toBeVisible();
    const guest = await browser.newPage({ viewport: { width, height: 900 } });
    await guest.route("**/api/**", (route) =>
      route.fulfill({ status: 401, json: { detail: "Unauthorized" } }),
    );
    await guest.goto(url);
    await expect(guest.locator("input[name=invitation]")).toBeVisible({
      timeout: 15000,
    });
    await expect(guest).toHaveURL(url);
    await expect(guest.getByText("Về tài khoản hiện tại")).toHaveCount(0);
    const mismatch =
      "Email không khớp với lời mời. Hãy nhập đúng email đã nhận mã.";
    const existing =
      "Tài khoản này đã gia nhập công ty khác. Mỗi tài khoản nhân viên chỉ được tham gia một công ty.";
    await guest.route("**/api/v1/auth/register", (route) => {
      const matched =
        route.request().postDataJSON().login === "invited@example.test";
      return route.fulfill({
        status: matched ? 409 : 422,
        json: { message: matched ? existing : mismatch },
      });
    });
    const email = guest.locator("input[name=login]");
    await email.fill("wrong@example.test");
    for (const name of ["password", "confirm"])
      await guest.locator("input[name=" + name + "]").fill("Sample-Test-2026!");
    await guest.locator("input[name=invitation]").fill("a".repeat(43));
    await guest
      .locator(".privacy-acknowledgement input[type=checkbox]")
      .check();
    const submit = guest.locator("form button[type=submit]");
    await submit.click();
    await expect(guest.getByText(mismatch, { exact: true })).toBeVisible();
    await email.fill("Invited@example.test");
    await submit.click();
    await expect(guest.getByText(existing, { exact: true })).toBeVisible();
    await guest.close();
    expect(creates).toBe(1);
    expect(errors).toEqual([]);
    console.log(width, "OK");
    await page.close();
  }
} finally {
  await browser.close();
}
