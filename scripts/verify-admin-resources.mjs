import { createRequire } from "node:module";
import fs from "node:fs/promises";
const require = createRequire(new URL("../frontend/package.json", import.meta.url));
const { chromium, expect } = require("@playwright/test");
const dir = "docs/verification/admin-resources-2026-12-02";
await fs.mkdir(dir, { recursive: true });
const browser = await chromium.launch({ channel: "msedge", headless: true });
const results = [];
try {
  for (const width of [390, 1440]) {
    const page = await browser.newPage({ viewport: { width, height: 1000 }, reducedMotion: "reduce" });
    const errors = [];
    page.on("pageerror", e => errors.push(e.message));
    const accounts = Array.from({length: 61}, (_, i) => ({id: `e${i}`, name: `Nhân viên ${String(i).padStart(2, "0")}`, role: "employee", active: true, version: 1, branch_name: "Cơ sở 00"}));
    const branches = Array.from({length: 21}, (_, i) => ({id: `b${i}`, name: `Cơ sở ${String(i).padStart(2, "0")}`, address: "Địa chỉ kiểm thử", owner_name: "Chủ cơ sở", active: true, version: 1}));
    const role = {id: "r1", name: "Quản lý nhân viên", active: true, version: 1, permissions: ["employees.read", "employees.write"]};
    let grant = null;
    let writes = 0;
    await page.route("**/api/**", async route => {
      const req = route.request(), url = new URL(req.url()), p = url.pathname.replace("/api/v1", "");
      let body = [], status = 200;
      const n = Number(url.searchParams.get("page") || 1);
      if (p === "/auth/refresh") body = {access_token:"fixture"};
      else if (p === "/me") body = {id:"admin", name:"Quản trị kiểm thử", role:"admin", mfa_enabled:true, mfa_verified:true, can_manage_branch:false, branch:{id:"b0",name:"KHub",revision:1}};
      else if (p === "/branches") body = branches;
      else if (p === "/organizations") body = {items:[{id:"org",name:"Doanh nghiệp thử",owner_name:"Chủ cơ sở",owner_active:true,active:true,branch_count:21}],total:1};
      else if (p === "/admin/analytics") { status = 503; body = {message: "Không có dữ liệu phân tích trong bài kiểm tra phân quyền."}; }
      else if (p === "/admin/operations") body = {database:{status:"ok"},generated_at:new Date().toISOString()};
      else if (p === "/admin/backups") body = {provider:{configured:true},items:[]};
      else if (p === "/admin/overview") body = {accounts:[{role:"employee",total:61,active:61,inactive:0}],generated_at:new Date().toISOString()};
      else if (p === "/admin/revenue") body = {month:"2026-12",net_vnd:0,gross_vnd:0,reversed_vnd:0,total:0,items:[],page_size:30};
      else if (p === "/admin/accounts" && req.method() === "GET") {
        const search = url.searchParams.get("search") || "";
        const filtered = accounts.filter(a => a.name.includes(search));
        body = {items:filtered.slice((n - 1) * 30,n * 30),total:filtered.length,page_size:30};
      } else if (p === "/admin/accounts" && req.method() === "POST") {
        const d=req.postDataJSON(); accounts.push({id:"created",name:d.name,role:"employee",active:true,version:1,branch_name:"Cơ sở 00"}); body={id:"created"}; writes++;
      } else if (/^\/admin\/accounts\/e\d+$/.test(p)) {
        const account=accounts.find(a => p.endsWith("/"+a.id)); Object.assign(account,{name:req.postDataJSON().name,version:account.version+1});body=account;writes++;
      } else if (p.endsWith("/history")) body={items:[{id:"h1",active:false,reason:"Lịch sử kiểm thử",actor_name:"Quản trị",created_at:new Date().toISOString()}],total:31};
      else if (p.endsWith("/status") && p.startsWith("/admin/accounts")) {const a=accounts.find(a=>p.includes("/"+a.id+"/"));Object.assign(a,{active:req.postDataJSON().active,version:a.version+1});body=a;writes++;}
      else if (p.endsWith("/access")) {
        const kind=url.searchParams.get("kind");body={items:kind==="roles"?[role]:kind==="grants"?(grant?[grant]:[]):[{id:"e0",name:accounts[0].name}],total:kind==="grants"?(grant?1:0):1,catalog:[{code:"employees.read",label:"Xem nhân viên",group:"Nhân viên"},{code:"employees.write",label:"Thêm, sửa, ngừng nhân viên",group:"Nhân viên"}]};
      } else if (p.endsWith("/grants")) {const d=req.postDataJSON();grant={id:"g1",user_id:"e0",name:accounts[0].name,role_id:"r1",role_name:role.name,active:d.active,effective:d.active,department_id:null,version:(grant?.version||0)+1};body={ok:true};writes++;}
      else if (p.includes("/roles/")) {Object.assign(role,req.postDataJSON(),{version:role.version+1});body=role;writes++;}
      else if (p.startsWith("/admin/branches/") && req.method()==="PUT") {const d=req.postDataJSON();Object.assign(branches[0],d,{version:branches[0].version+1});body={ok:true};writes++;}
      else if (p === "/admin/branches" && req.method()==="POST") {const d=req.postDataJSON();branches.push({id:"b-new",...d,active:true,version:1,owner_name:"Chủ cơ sở"});body={id:"b-new"};writes++;}
      else if (p.startsWith("/branches/") && p.endsWith("/status")) {Object.assign(branches[0],{active:req.postDataJSON().active,version:branches[0].version+1});body={ok:true};writes++;}
      await route.fulfill({status,json:body});
    });
    await page.goto("http://localhost:5173/app");
    async function nav(name) {
      if (width < 800) await page.getByRole("button", { name: "Mở điều hướng", exact: true }).click();
      const group = name === "Cơ sở" ? "Thương hiệu & cơ sở" : "Tài khoản & bảo mật";
      await page.getByRole("button", { name: group, exact: true }).click();
      await page.getByRole("button", { name, exact: true }).click();
    }
    await nav("Tài khoản & người dùng");
    const pager=page.locator(".admin-shared-pagination").filter({has:page.getByLabel("Số tài khoản mỗi trang")});
    await pager.getByRole("button",{name:"Trang cuối",exact:true}).click();
    await expect(page.getByText("3 / 3",{exact:true})).toBeVisible();
    await expect(pager.getByRole("button",{name:"Trang sau",exact:true})).toBeDisabled();
    await page.getByLabel("Tìm tài khoản",{exact:true}).fill("Nhân viên 00");
    await expect(page.getByText("1 / 1",{exact:true})).toBeVisible();
    await page.getByRole("button",{name:"Sửa",exact:true}).click();
    await page.getByLabel("Tên hiển thị tài khoản",{exact:true}).fill("Tên đã cập nhật");
    await page.getByLabel("Lý do cập nhật tài khoản",{exact:true}).fill("Sửa tên tài khoản kiểm thử");
    await page.getByRole("button",{name:"Lưu cập nhật",exact:true}).click();
    await expect(page.getByRole("dialog")).toHaveCount(0);
    await page.getByLabel("Tìm tài khoản",{exact:true}).fill("Tên đã cập nhật");
    await expect(page.getByText("Tên đã cập nhật",{exact:true})).toBeVisible();
    const lock=page.getByRole("button",{name:"Khóa tài khoản",exact:true});
    await expect(lock).toHaveCSS("color","rgb(180, 35, 24)");
    await lock.hover();await expect(lock).toHaveCSS("background-color","rgb(180, 35, 24)");
    await page.getByRole("button",{name:"Xóa quyền truy cập",exact:true}).click();
    await expect(page.getByRole("dialog")).toContainText("Hồ sơ, lịch, công và lịch sử liên quan được giữ");
    await page.getByLabel("Lý do thay đổi",{exact:true}).fill("Thu hồi truy cập kiểm thử");
    await page.getByRole("button",{name:"Xác nhận khóa tài khoản",exact:true}).click();
    await expect(page.getByRole("button",{name:"Mở tài khoản",exact:true})).toHaveCSS("color","rgb(22, 101, 52)");
    await page.getByRole("button",{name:"Lịch sử trạng thái Tên đã cập nhật",exact:true}).click();
    await page.locator(".admin-shared-pagination").filter({has:page.getByLabel("Số thay đổi mỗi trang")}).getByRole("button",{name:"Trang sau",exact:true}).click();
    await expect(page.getByRole("dialog")).toContainText("2 / 2");await page.keyboard.press("Escape");
    await page.getByRole("button",{name:"Thêm tài khoản nhân viên",exact:true}).click();
    await page.getByLabel("Tên hiển thị tài khoản",{exact:true}).fill("Tài khoản mới");
    await page.getByLabel("Cơ sở của nhân viên",{exact:true}).selectOption("b0");
    await page.getByLabel("Tên đăng nhập",{exact:true}).fill("new.employee");
    await page.getByLabel("Mật khẩu ban đầu",{exact:true}).fill("Fixture-Password-Only-2026!");
    await page.getByLabel("Lý do cập nhật tài khoản",{exact:true}).fill("Tạo tài khoản kiểm thử");
    await page.getByRole("button",{name:"Tạo tài khoản",exact:true}).click();await expect(page.getByRole("dialog")).toHaveCount(0);
    await page.screenshot({path:`${dir}/accounts-${width}.png`,fullPage:true});
    await nav("Cơ sở");
    const branchPager=page.locator(".admin-shared-pagination").filter({has:page.getByLabel("Số cơ sở mỗi trang")});
    await branchPager.getByRole("button",{name:"Trang sau",exact:true}).click();await expect(page.getByText("2 / 2",{exact:true})).toBeVisible();
    await branchPager.getByRole("button",{name:"Trang đầu",exact:true}).click();
    const first=page.locator(".ac-table tbody tr").first();
    await first.getByRole("button",{name:"Sửa",exact:true}).click();await page.getByLabel("Tên cơ sở",{exact:true}).fill("Cơ sở đã sửa");await page.getByLabel("Lý do lưu cơ sở",{exact:true}).fill("Sửa danh mục cơ sở thử");await page.getByRole("button",{name:"Lưu cập nhật cơ sở",exact:true}).click();await expect(page.getByRole("dialog")).toHaveCount(0);
    await first.getByRole("button",{name:"Phân quyền",exact:true}).click();
    await page.getByLabel("Nhân viên được cấp quyền",{exact:true}).selectOption("e0");await page.getByLabel("Vai trò sẽ cấp",{exact:true}).selectOption("r1");await page.getByLabel("Lý do cấp quyền",{exact:true}).fill("Cấp quyền quản lý thử");await page.getByRole("button",{name:"Xác nhận cấp quyền",exact:true}).click();await expect(page.getByRole("button",{name:"Thu hồi quyền",exact:true})).toBeVisible();
    const revoke = page.getByRole("button", { name: "Thu hồi quyền", exact: true });
    await revoke.click();
    const confirmation = page.getByRole("dialog", { name: "Thu hồi quyền", exact: true });
    await expect(confirmation).toContainText(accounts[0].name);
    await expect(confirmation).toContainText(role.name);
    const reason = confirmation.getByLabel(/Lý do thay đổi quyền/);
    await expect(reason).toBeInViewport();
    const beforeCancel = writes;
    await confirmation.getByRole("button", { name: "Hủy", exact: true }).click();
    expect(writes).toBe(beforeCancel);
    await revoke.click();
    await reason.fill("Thu hồi quyền kiểm thử");
    await confirmation.getByRole("button", { name: "Xác nhận thu hồi quyền" }).click();
    await expect(page.getByRole("button", { name: "Cấp lại quyền", exact: true })).toBeVisible();
    expect(writes).toBe(beforeCancel + 1);
    await page.screenshot({path:`${dir}/permissions-${width}.png`,fullPage:true});
    expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);
    await page.keyboard.press("Escape");
    await page.getByRole("button",{name:"Thêm cơ sở",exact:true}).click();
    await page.getByLabel("Doanh nghiệp sở hữu",{exact:true}).selectOption("org");
    await page.getByLabel("Tên cơ sở",{exact:true}).fill("Cơ sở mới kiểm thử");
    await page.getByLabel("Lý do lưu cơ sở",{exact:true}).fill("Thêm cơ sở kiểm thử");
    await page.getByRole("button",{name:"Tạo cơ sở",exact:true}).click();
    await expect(page.getByRole("dialog")).toHaveCount(0);
    await page.screenshot({path:`${dir}/branches-${width}.png`,fullPage:true});
    expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);
    expect(errors).toEqual([]);expect(writes).toBe(7);
    results.push({width,pagination:"pass",accountCreateEditStopAccess:"pass",branchEdit:"pass",grantAndRevoke:"pass",semanticColors:"pass",rootOverflow:false,errors,writes});
    await page.close();
  }
  await fs.writeFile(`${dir}/results.json`,JSON.stringify(results,null,2));console.log(JSON.stringify(results));
} finally {await browser.close();}
