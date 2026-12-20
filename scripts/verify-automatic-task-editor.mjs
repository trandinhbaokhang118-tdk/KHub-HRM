import { createRequire } from "node:module";
import fs from "node:fs/promises";

const require = createRequire(
  new URL("../frontend/package.json", import.meta.url),
);
const { chromium, expect } = require("@playwright/test");
const origin = process.env.KHUB_TEST_ORIGIN || "http://localhost:5173";
const output = ".run/automatic-task-editor";
await fs.mkdir(output, { recursive: true });
const browser = await chromium.launch({ channel: "msedge", headless: true });
const fixtures = Array.from({ length: 32 }, (_, index) => ({
  id: String(index),
  title: index === 31 ? "Quy tắc cuối ca" : "Quy tắc " + index,
  name: "Test Employee",
  employee_id: "emp1",
  description: "",
  checklist: ["Kiểm tra quầy"],
  weekdays: [0, 1, 2, 3, 4, 5, 6],
  run_time: "08:00",
  due_minutes: 60,
  next_run_at: "2026-12-07T01:00:00Z",
  active: true,
  version: 1,
}));
const results = [];
try {
  for (const width of [1440, 390]) {
    const page = await browser.newPage({ viewport: { width, height: 844 } });
    const errors = [];
    let rows = [];
    page.on("pageerror", (error) => errors.push(error.message));
    await page.route("**/api/**", async (route) => {
      const url = new URL(route.request().url());
      const path = url.pathname.replace("/api/v1", "");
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
          { id: "b", name: "Test Branch", active: true },
          { id: "other", name: "Other", active: true },
        ];
      if (path === "/task-rules/departments")
        body =
          route.request().headers()["x-branch-id"] === "other"
            ? [{ id: "kitchen", name: "Bếp", employee_ids: ["cook1", "cook2"] }]
            : [];
      if (path === "/task-rules/department") body = { created: 2 };
      if (path === "/task-rules") {
        const offset = 30 * (Number(url.searchParams.get("page") || "1") - 1);
        body =
          route.request().method() === "POST"
            ? { id: "new" }
            : {
                items: rows.slice(offset, offset + 30),
                total: rows.length,
              };
      }
      if (path === "/employees")
        body = {
          items: [
            { id: "emp1", name: "Test Employee", code: "E01", active: true },
          ],
          total: 1,
        };
      if (path === "/approvals")
        body = { items: [], total: 0, counts: {}, category_counts: {} };
      if (path === "/account/profile") body = { personal: {}, version: 0 };
      if (path === "/account/profile-history") body = { items: [], total: 0 };
      if (path === "/mobile/own-profile")
        body = {
          name: "Test Account",
          code: "TEST",
          position: "Test",
          personal: {},
        };
      await route.fulfill({ json: body });
    });
    await page.goto(origin + "/tasks/automatic");
    const list = page.locator(".task-rules-page");
    await expect(list.getByText("Chưa có dữ liệu")).toBeVisible({
      timeout: 30000,
    });
    await expect(list.getByRole("columnheader")).toHaveCount(7);
    await expect(list.getByLabel("Cơ sở", { exact: true })).toHaveValue("b");
    await page.screenshot({ path: output + "/list-" + width + ".png" });
    rows = fixtures;
    const reset = list.getByRole("button", { name: "Đặt lại bộ lọc" });
    await reset.click();
    await expect(list.getByText("Tổng 32")).toBeVisible();
    await list.getByRole("button", { name: "Trang sau" }).click();
    await expect(list.getByText("2 / 2")).toBeVisible();
    const search = list.getByRole("textbox", { name: "Tìm kiếm theo tên" });
    await search.fill("CUỐI CA");
    await search.press("Enter");
    await expect(list.getByText("Tổng 1", { exact: true })).toBeVisible();
    await expect(list.getByText("Quy tắc cuối ca")).toBeVisible();
    const add = list.getByRole("button", { name: "Thêm mới", exact: true });
    await add.click();
    const editor = page.getByRole("dialog", {
      name: "Thêm cấu hình giao việc tự động",
    });
    await editor
      .getByLabel("Tên cấu hình", { exact: true })
      .fill("Kiểm tra đầu ca");
    await page.screenshot({
      path: output + "/configuration-" + width + ".png",
    });
    const addItem = editor.getByRole("button", { name: "Thêm công việc mới" });
    await addItem.click();
    const item = page.getByRole("dialog", {
      name: "Thêm công việc",
      exact: true,
    });
    const photo = page.getByRole("switch", { name: /Yêu cầu chụp ảnh/ });
    await expect(photo).not.toBeChecked();
    const minimum = page.getByRole("spinbutton", { name: /Số ảnh tối thiểu/ });
    const source = page.getByRole("combobox", {
      name: /Cách cung cấp hình ảnh/,
    });
    await expect(minimum).toHaveCount(0);

    await expect(
      item.getByRole("textbox", { name: "Tên công việc" }),
    ).toBeFocused();
    await photo.check();
    await item
      .getByRole("textbox", { name: "Tên công việc" })
      .fill("Mục hủy thử");
    await item.getByRole("button", { name: "Quay lại" }).click();
    await expect(editor.locator(".tre-item")).toHaveCount(0);
    await expect(addItem).toBeFocused();
    await addItem.click();
    await item
      .getByRole("textbox", { name: "Tên công việc" })
      .fill("Kiểm tra dụng cụ");
    await item
      .getByRole("textbox", { name: "Nội dung công việc" })
      .fill("Kiểm tra khu vực trước khi mở cửa.");
    await expect(photo).not.toBeChecked();
    await photo.check();
    await expect(minimum).toHaveValue("1");
    await expect(source).toHaveValue("either");
    await minimum.fill("");
    await expect(minimum).toHaveAttribute("aria-invalid", "true");
    await minimum.fill("11");
    await expect(minimum).toHaveAttribute("aria-invalid", "true");
    await minimum.fill("2");
    await source.selectOption("camera");
    await page.screenshot({ path: output + "/item-" + width + ".png" });
    await item.getByRole("button", { name: "Lưu", exact: true }).click();
    await expect(item).toHaveCount(0);
    await expect(editor.locator(".tre-item > span")).toHaveText(
      "Kiểm tra dụng cụ",
    );
    const edit = editor.getByRole("button", { name: "Sửa công việc 1" });
    await edit.click();
    await expect(photo).toBeChecked();
    await photo.uncheck();
    await expect(minimum).toHaveCount(0);
    await expect(source).toHaveCount(0);
    const editing = page.getByRole("dialog", {
      name: "Sửa công việc",
      exact: true,
    });
    await editing.getByRole("button", { name: "Quay lại" }).click();
    await edit.click();
    await expect(photo).toBeChecked();
    await expect(minimum).toHaveValue("2");
    await expect(source).toHaveValue("camera");
    await editing.getByRole("button", { name: "Lưu", exact: true }).click();
    await page.screenshot({ path: output + "/saved-" + width + ".png" });
    await editor
      .locator(".tre-progress")
      .getByRole("button", { name: /Đối tượng áp dụng/ })
      .click();
    await editor.getByRole("button", { name: /Chọn nhân viên/ }).click();
    await editor.getByRole("radio", { name: /Test Employee/ }).check();
    await page.screenshot({ path: output + "/target-" + width + ".png" });
    await editor
      .locator(".tre-progress")
      .getByRole("button", { name: /Đặt lịch/ })
      .click();
    await editor.getByRole("button", { name: /Chu kỳ áp dụng/ }).click();
    await editor.getByRole("checkbox", { name: "Chủ nhật" }).uncheck();
    await editor.getByLabel("Giờ bắt đầu").fill("23:30");
    await editor.getByLabel("Giờ kết thúc").fill("01:00");
    await editor
      .locator(".tre-progress")
      .getByRole("button", { name: /Thông báo/ })
      .click();
    await expect(
      editor.getByRole("button", { name: /Thông báo/, exact: false }).first(),
    ).toHaveAttribute("aria-current", "step");
    await page.screenshot({ path: output + "/schedule-" + width + ".png" });
    const posted = page.waitForRequest(
      (request) =>
        request.method() === "POST" &&
        new URL(request.url()).pathname.endsWith("/task-rules"),
    );
    await editor.getByRole("button", { name: "Lưu", exact: true }).click();
    expect((await posted).postDataJSON()).toMatchObject({
      employee_id: "emp1",
      title: "Kiểm tra đầu ca",
      checklist: ["Kiểm tra dụng cụ"],
      require_photo: true,
      min_photos: 2,
      camera_only: true,
      description: "Kiểm tra khu vực trước khi mở cửa.",
      weekdays: [0, 1, 2, 3, 4, 5],
      run_time: "23:30",
      due_minutes: 90,
    });
    await expect(editor).toHaveCount(0);
    await add.click();
    await editor.getByRole("button", { name: "Mẫu công việc" }).click();
    await page
      .getByRole("dialog", { name: "Mẫu công việc" })
      .getByRole("button", { name: "Mở ca" })
      .click();
    await expect(editor.locator(".tre-item")).toHaveCount(3);
    await expect(
      editor.getByRole("radio", { name: /Checklist/ }),
    ).toBeChecked();
    await editor
      .getByLabel("Tên cấu hình", { exact: true })
      .fill("Mở ca bộ phận");
    const manualScroll = async (target) => {
      await editor.locator(".form-fields").evaluate((el, id) => {
        const section = el.querySelector("#tre-progress-" + id);
        el.scrollTop +=
          section.getBoundingClientRect().top -
          el.getBoundingClientRect().top -
          58;
      }, target);
      await expect(
        editor.locator(".tre-progress [aria-current=step]"),
      ).toContainText(
        {
          target: "Đối tượng áp dụng",
          schedule: "Đặt lịch",
          notify: "Thông báo",
        }[target],
      );
    };
    await manualScroll("target");
    await editor.getByRole("button", { name: /Chọn nhân viên/ }).click();
    await editor.getByRole("radio", { name: /Test Employee/ }).check();
    await editor.getByLabel(/Chi nhánh áp dụng/).selectOption("other");
    await expect(
      editor.getByRole("button", { name: "Lưu", exact: true }),
    ).toBeDisabled();
    await editor.getByRole("button", { name: "Bộ phận", exact: true }).click();
    await editor
      .getByRole("combobox", { name: /Bộ phận/ })
      .selectOption("kitchen");
    await expect(editor.getByText(/Tổng cộng 2 cấu hình/)).toBeVisible();
    await page.screenshot({ path: output + "/department-" + width + ".png" });
    await manualScroll("schedule");
    await editor
      .getByRole("button", { name: /Khoảng thời gian áp dụng/ })
      .click();
    await editor.getByLabel("Ngày bắt đầu").fill("2030-01-01");
    await editor.getByLabel("Ngày kết thúc").fill("2030-01-30");
    await editor.getByRole("button", { name: "Xóa giới hạn ngày" }).click();
    await expect(editor.getByLabel("Ngày bắt đầu")).toHaveValue("");
    await editor.getByLabel("Ngày bắt đầu").fill("2030-01-02");
    await editor.getByRole("switch", { name: /Lặp lại nhiều/ }).check();
    await editor.locator(".tre-repeat input[type=time]").first().fill("14:00");
    await editor.getByRole("button", { name: "Thêm giờ giao" }).click();
    await editor.getByRole("button", { name: "Xóa giờ giao lần 3" }).click();
    await editor.getByRole("switch", { name: /hoàn thành muộn/ }).uncheck();
    await editor.getByRole("switch", { name: /Chỉ giao việc/ }).check();
    await manualScroll("notify");
    await editor.getByRole("switch", { name: /Gửi thông báo/ }).uncheck();
    await editor.getByLabel(/Nhắc nhở hoàn thành/).selectOption("15");
    const offsets = await editor.getByRole("switch").evaluateAll((inputs) =>
      inputs.map((input) => {
        const style = getComputedStyle(input, "::before");
        const y =
          parseFloat(style.top) +
          new DOMMatrix(style.transform).m42 +
          parseFloat(style.height) / 2;
        return Math.abs(y - input.clientHeight / 2);
      }),
    );
    expect(Math.max(...offsets)).toBeLessThan(0.6);
    const batch = page.waitForRequest((r) =>
      r.url().endsWith("/task-rules/department"),
    );
    await editor.getByRole("button", { name: "Lưu", exact: true }).click();
    const request = await batch;
    expect(request.headers()["x-branch-id"]).toBe("other");
    expect(request.postDataJSON()).toMatchObject({
      department_id: "kitchen",
      employee_ids: ["cook1", "cook2"],
      rule: {
        options: {
          start: "2030-01-02",
          extra_times: ["14:00"],
          notify_completion: false,
          allow_late: false,
          attendance: true,
          reminder: 15,
        },
      },
    });
    await expect(editor).toHaveCount(0);
    await expect(list.getByText(/Đã tạo 2 cấu hình/)).toBeVisible();
    expect(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth,
      ),
    ).toBe(true);
    expect(errors).toEqual([]);
    results.push({
      width,
      pagination: true,
      filterAcrossPages: true,
      nestedDialog: true,
      overnightPayload: true,
      templates: true,
      manualScroll: true,
      department: true,
      schedule: true,
      reminders: true,
      offsets,
      errors,
    });
    await page.close();
  }
} finally {
  await browser.close();
}
await fs.writeFile(output + "/results.json", JSON.stringify(results, null, 2));
console.log(JSON.stringify(results));
