import { createRequire } from 'node:module';
import fs from 'node:fs/promises';
const require = createRequire(new URL('../frontend/package.json', import.meta.url));
const { chromium, expect } = require('@playwright/test');
const dir = new URL('../docs/verification/task-sidebar-2026-11-18/', import.meta.url);
await fs.mkdir(dir, { recursive: true });
const browser = await chromium.launch({ channel: 'msedge', headless: true });
const tomorrow = () => new Date(new Date(Date.now() + 864e5 + 7 * 3600e3).toISOString().slice(0, 10) + 'T08:00:00+07:00').toISOString();
try {
  const results = [];
  for (const width of [1440, 360]) {
    const page = await browser.newPage({ viewport: { width, height: 900 }, reducedMotion: 'reduce', serviceWorkers: 'block' });
    let role = 'owner', tasks = [], rules = [], runs = [], failRun = true;
    const errors = [], writes = [], mineQueries = [];
    page.on('pageerror', error => errors.push(error.message));
    const task = (data, id = 'manual') => ({ id, employee_id: 'e', name: 'Nhân viên kiểm thử', version: 1, overdue: false, status: 'assigned', history: [], ...data, checklist: data.checklist.map(label => ({ label, done: false })) });
    await page.route('**/api/**', async route => {
      const request = route.request(), u = new URL(request.url()), p = u.pathname.replace('/api/v1', ''), method = request.method();
      const data = request.postData() ? request.postDataJSON() : null;
      const branch = { id: 'branch', name: 'Cơ sở kiểm thử', active: true };
      let body = [], status = 200;
      if (p === '/auth/refresh') body = { access_token: 'fixture' };
      else if (p === '/me') body = { id: 'actor', name: 'Người kiểm thử', role, employee_id: role === 'employee' ? 'e' : null, can_manage_branch: role === 'owner', branch, mfa_enabled: true, mfa_verified: true };
      else if (p === '/branches') body = [branch];
      else if (p === '/employees') body = { items: [{ id: 'e', code: 'QA', name: 'Nhân viên kiểm thử', active: true, has_account: true }], total: 1 };
      else if (p === '/staff-tasks' && method === 'GET') {
        mineQueries.push(u.searchParams.get('mine'));
        const rows = tasks.filter(t => (role === 'owner' && u.searchParams.get('mine') !== 'true' || t.employee_id === 'e') && (!u.searchParams.get('status') || t.status === u.searchParams.get('status')));
        body = { items: rows, total: rows.length };
      } else if (p === '/staff-tasks' && method === 'POST') { body = task(data); tasks.push(body); status = 201; }
      else if (p === '/staff-tasks/manual/progress') { tasks[0].checklist = tasks[0].checklist.map((item, i) => ({ ...item, done: data.done[i] })); tasks[0].version++; body = tasks[0]; }
      else if (p === '/staff-tasks/manual/submit') { tasks[0].status = 'submitted'; tasks[0].version++; body = tasks[0]; }
      else if (p === '/staff-tasks/manual/approve') { tasks[0].status = 'completed'; tasks[0].version++; body = tasks[0]; }
      else if (p === '/task-rules' && method === 'GET') body = { items: rules, total: rules.length };
      else if (p === '/task-rules' && method === 'POST') { body = { id: 'rule', name: 'Nhân viên kiểm thử', active: true, version: 1, next_run_at: tomorrow(), last_result: '', ...data }; rules.push(body); status = 201; }
      else if (p === '/task-rules/rule' && method === 'PUT') { rules[0] = { ...rules[0], ...data, version: rules[0].version + 1, last_result: 'Đã cập nhật cấu hình' }; body = rules[0]; }
      else if (p === '/task-rules/rule/run') {
        if (failRun) { status = 409; body = { message: 'Quy tắc chưa đến lượt chạy' }; }
        else { rules[0].last_result = 'Đã giao việc'; rules[0].version++; rules[0].next_run_at = tomorrow(); tasks.push(task({ ...rules[0], due_at: tomorrow() }, 'recurring')); runs = [{ id: 'run', run_at: new Date().toISOString(), status: 'created', task_id: 'recurring', created_at: new Date().toISOString() }]; body = rules[0]; }
      } else if (p === '/task-rules/rule/runs') body = runs;
      if (['POST','PUT'].includes(method) && !p.startsWith('/auth/')) writes.push({ path: p, method, status });
      await route.fulfill({ status, contentType: 'application/json', body: JSON.stringify(body) });
    });
    const dialog = page.getByRole('dialog');
    await page.goto('http://localhost:5173/tasks');
    await page.getByRole('button', { name: 'Giao việc', exact: true }).click();
    await dialog.getByLabel('Tên công việc', { exact: true }).fill('Vệ sinh quầy kiểm thử');
    await dialog.getByLabel('Người nhận', { exact: true }).selectOption('e');
    await dialog.getByLabel('Hạn hoàn thành (giờ Việt Nam)', { exact: true }).fill(new Date(Date.now() + 864e5 + 7 * 3600e3).toISOString().slice(0,16));
    await dialog.getByLabel('Checklist — mỗi dòng một mục', { exact: true }).fill('Kiểm tra dụng cụ\nVệ sinh quầy');
    await dialog.getByRole('button', { name: 'Giao việc', exact: true }).click();
    await expect(dialog).toHaveCount(0);
    role = 'employee'; await page.goto('http://localhost:5173/tasks');
    await expect(page).toHaveURL(/\/tasks\/mine$/);
    await expect(page.getByRole('button', { name: 'Gửi kiểm tra', exact: true })).toBeDisabled();
    await page.getByRole('checkbox', { name: 'Kiểm tra dụng cụ', exact: true }).check();
    await expect(page.getByRole('checkbox', { name: 'Vệ sinh quầy', exact: true })).toBeEnabled();
    await page.getByRole('checkbox', { name: 'Vệ sinh quầy', exact: true }).check();
    await page.getByRole('button', { name: 'Gửi kiểm tra', exact: true }).click();
    await dialog.getByLabel('Ghi chú / lý do').fill('Đã làm xong, đề nghị kiểm tra');
    await dialog.getByRole('button', { name: 'Xác nhận', exact: true }).click();
    await expect(dialog).toHaveCount(0);
    await expect(page.getByRole('button', { name: 'Duyệt hoàn thành', exact: true })).toHaveCount(0);
    role = 'owner'; await page.goto('http://localhost:5173/tasks');
    await page.getByRole('button', { name: 'Duyệt hoàn thành', exact: true }).click();
    await dialog.getByLabel('Ghi chú / lý do').fill('Đã kiểm tra quầy và dụng cụ');
    await dialog.getByRole('button', { name: 'Xác nhận', exact: true }).click();
    await expect(dialog).toHaveCount(0);
    await expect(page.locator('main article')).toContainText('Hoàn thành');
    if (width === 360) await page.getByRole('button', { name: 'Mở điều hướng', exact: true }).click();
    await page.getByRole('link', { name: 'Giao việc tự động', exact: true }).click();
    await page.getByRole('button', { name: 'Thêm quy tắc', exact: true }).click();
    await dialog.getByLabel('Tên việc lặp').fill('Mở quầy tự động kiểm thử');
    await dialog.getByLabel('Người nhận việc lặp').selectOption('e');
    await dialog.getByLabel('Checklist việc lặp — mỗi dòng một mục').fill('Kiểm tra nguồn điện\nChuẩn bị quầy');
    await dialog.getByRole('button', { name: 'Lưu và bật quy tắc', exact: true }).click();
    await expect(dialog).toHaveCount(0);
    await expect(page.locator('main article')).toContainText('Chưa chạy lần nào');
    await page.getByRole('button', { name: 'Kiểm tra lượt đến hạn', exact: true }).click();
    await dialog.getByRole('button', { name: 'Chạy lượt đến hạn', exact: true }).click();
    await expect(dialog.getByRole('alert')).toContainText('chưa đến lượt');
    failRun = false; rules[0].next_run_at = new Date(Date.now() - 60000).toISOString();
    await dialog.getByRole('button', { name: 'Chạy lượt đến hạn', exact: true }).click();
    await expect(dialog).toHaveCount(0);
    await expect(page.locator('main article')).toContainText('Đã giao việc');
    await page.getByRole('button', { name: 'Lịch sử giao tự động', exact: true }).click();
    await expect(dialog).toContainText('Đã tạo công việc');
    await page.keyboard.press('Escape');
    await page.getByRole('button', { name: 'Sửa quy tắc', exact: true }).click();
    await dialog.getByRole('checkbox', { name: 'Bật quy tắc', exact: true }).uncheck();
    await dialog.getByRole('button', { name: 'Lưu quy tắc', exact: true }).click();
    await expect(dialog).toHaveCount(0);
    await expect(page.getByRole('button', { name: 'Kiểm tra lượt đến hạn', exact: true })).toBeDisabled();
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
    await page.screenshot({ path: new URL(`task-rules-${width}.png`, dir).pathname.replace(/^\/(\w:)/, '$1'), fullPage: true });
    await page.goto('http://localhost:5173/tasks/mine');
    await expect(page.getByRole('heading', { name: 'Tài khoản chưa có hồ sơ nhân viên', exact: true })).toBeVisible();
    role = 'employee'; await page.goto('http://localhost:5173/tasks/automatic');
    await expect(page).toHaveURL(/\/tasks\/mine$/);
    await expect(page.locator('main article')).toHaveCount(2);
    expect(mineQueries).toContain('true'); expect(tasks).toHaveLength(2);
    expect(errors).toEqual([]);
    results.push({ width, manualCreate: true, personalRoute: true, checklistSubmitReview: true, independentApproval: true, ruleCreate: true, notDue: true, runRetry: true, runHistory: true, pause: true, ownerPersonalEmpty: true, employeeAutoDenied: true, errors });
    await page.close();
  }
  await fs.writeFile(new URL('results.json', dir), JSON.stringify({ scope: 'Browser fixtures; actual worker/dedupe tested on PostgreSQL', results }, null, 2));
  console.log(JSON.stringify(results));
} finally { await browser.close(); }
