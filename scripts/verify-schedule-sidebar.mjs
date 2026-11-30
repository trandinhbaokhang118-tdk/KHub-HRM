import { createRequire } from 'node:module';
import fs from 'node:fs/promises';
const require = createRequire(new URL('../frontend/package.json', import.meta.url));
const { chromium, expect } = require('@playwright/test');
const dir = new URL('../docs/verification/schedule-sidebar-2026-11-18/', import.meta.url);
await fs.mkdir(dir, { recursive: true });
const browser = await chromium.launch({ channel: 'msedge', headless: true });
const results = [];
try {
  for (const width of [1440, 360]) {
    const page = await browser.newPage({ viewport: { width, height: 900 }, reducedMotion: 'reduce', serviceWorkers: 'block' });
    let version = 1, branchRevision = 1, state = 'draft', validationValid = false, failPublish = true, jobMode = 'stale', jobCounter = 0, readOnly=false;
    const writes = [], errors = [], employeePages = [];
    const assignment = { id: 'assignment', employee_id: 'e101', shift_id: 'shift', requirement_id: 'requirement', locked: false };
    page.on('pageerror', error => errors.push(error.message));
    await page.route('**/api/**', async route => {
      const request = route.request(), u = new URL(request.url()), p = u.pathname.replace('/api/v1', ''), method = request.method();
      const branch = { id: 'branch', name: 'Cơ sở kiểm thử', active: true, revision: branchRevision, daily_minutes: 480, rest_minutes: 480 };
      const schedule = () => ({ id: 'schedule', period_id: 'week', revision: 1, version, input_revision: branchRevision, state, assignments: [assignment] });
      let body = [], status = 200;
      if (p === '/auth/refresh') body = { access_token: 'fixture' };
      else if (p === '/me') body = { id: 'owner', name: 'Chủ kiểm thử', role: readOnly?'employee':'owner',permissions:readOnly?['schedule.read','employees.read']:undefined, can_manage_branch: true, employee_id: null, branch, mfa_enabled: true, mfa_verified: true };
      else if (p === '/branches') body = [branch];
      else if (p === '/periods') body = [{ id: 'week', start_at: '2030-01-06T17:00:00Z', end_at: '2030-01-13T17:00:00Z', deadline: '2030-01-05T17:00:00Z', registration_open: true }];
      else if (p === '/periods/week/shifts') body = [{ id: 'shift', period_id: 'week', label: 'Ca sáng kiểm thử', version: 1, start_at: '2030-01-07T01:00:00Z', end_at: '2030-01-07T05:00:00Z', requirements: [{ id: 'requirement', label: 'Phục vụ', headcount: 1, skills: {} }] }];
      else if (p === '/periods/week/schedules') { if (method === 'POST') { state = 'draft'; version++; body = schedule(); } else body = [schedule()]; }
      else if (p === '/employees') {
        const next = u.searchParams.get('page') === '2'; employeePages.push(next ? 2 : 1);
        body = { items: next ? [{ id: 'e101', code: 'E101', name: 'Nhân viên 101', skills: [] }] : Array.from({ length: 100 }, (_, i) => ({ id: `e${i}`, code: `E${i}`, name: `Nhân viên ${i}`, skills: [] })), total: 101 };
      } else if (p === '/schedules/schedule/validate') body = { valid: validationValid, violations: validationValid ? [] : [{ rule: 'rest', message: 'Thiếu thời gian nghỉ kiểm thử' }], shortage: [], assigned: 1, required: 1 };
      else if (p === '/schedules/schedule/publish') {
        if (failPublish) { status = 409; version++; branchRevision++; body = { message: 'Lịch đã thay đổi kiểm thử' }; }
        else { state = 'published'; version++; body = schedule(); }
      } else if (p === '/schedules/schedule/optimization-jobs') body = { id: `job-${++jobCounter}` };
      else if (/^\/optimization-jobs\/job-\d+$/.test(p)) body = { id: p.split('/').at(-1), status: jobMode, result: { solver_status: 'FEASIBLE', assignments: [assignment], validation: { valid: true, shortage: [], violations: [] }, seconds: 0.1 } };
      else if (/^\/optimization-jobs\/job-\d+\/apply$/.test(p)) { version++; body = schedule(); }
      if (method === 'POST' && !p.startsWith('/auth/')) writes.push({ path: p, body: request.postData() ? request.postDataJSON() : null, status });
      await route.fulfill({ status, contentType: 'application/json', body: JSON.stringify(body) });
    });
    await page.goto('http://localhost:5173/schedule/review');
    await expect(page.getByRole('heading', { name: 'Duyệt lịch làm việc', exact: true })).toBeVisible();
    const publish = page.getByRole('button', { name: 'Công bố lịch', exact: true });
    await expect(publish).toBeDisabled();
    await page.getByRole('button', { name: 'Kiểm tra', exact: true }).click();
    await expect(page.getByText('Thiếu thời gian nghỉ kiểm thử', { exact: true })).toBeVisible();
    await expect(publish).toBeDisabled();
    validationValid = true;
    await page.getByRole('button', { name: 'Kiểm tra', exact: true }).click();
    await expect(publish).toBeEnabled();
    await page.locator('.shift-slots button').click();
    const dialog = page.getByRole('dialog');
    await expect(dialog).toContainText('Nhân viên 101');
    await expect(dialog.getByRole('button', { name: 'Gợi ý nhân viên', exact: true })).toHaveCount(0);
    await expect(dialog.getByRole('button', { name: 'Bỏ gán', exact: true })).toHaveCount(0);
    await page.keyboard.press('Escape');
    await publish.click();
    await dialog.getByRole('button', { name: 'Xác nhận công bố', exact: true }).click();
    await expect(dialog.getByRole('alert')).toContainText('Lịch đã thay đổi');
    await page.keyboard.press('Escape');
    failPublish = false;
    await page.getByRole('button', { name: 'Kiểm tra', exact: true }).click();
    await expect(page.getByText('Dữ liệu lịch đã thay đổi. Bấm Kiểm tra lại trước khi công bố.', { exact: true })).toBeVisible();
    await expect(publish).toBeDisabled();
    await page.getByRole('button', { name: 'Kiểm tra', exact: true }).click();
    await expect(publish).toBeEnabled();
    await publish.click();
    await dialog.getByRole('button', { name: 'Xác nhận công bố', exact: true }).click();
    await expect(dialog).toHaveCount(0);
    await expect(publish).toBeDisabled();
    expect(writes.filter(w => w.path.endsWith('/publish'))[1].body).toEqual({ version: 2, input_revision: 2 });
    await page.locator('main nav[aria-label="Các bước lập lịch"]').getByRole('link', { name: 'Xếp lịch tự động', exact: true }).click();
    await expect(page.getByRole('heading', { name: 'Xếp lịch làm việc tự động', exact: true })).toBeVisible();
    await expect(page.getByRole('button', { name: 'Công bố lịch', exact: true })).toHaveCount(0);
    await page.getByRole('button', { name: 'Tạo bản điều chỉnh', exact: true }).click();
    await page.getByRole('button', { name: 'Tối ưu lịch', exact: true }).click();
    await dialog.getByRole('button', { name: 'Tìm phương án', exact: true }).click();
    await expect(dialog.getByRole('button', { name: 'Áp dụng vào bản nháp', exact: true })).toBeDisabled();
    await expect(dialog).toContainText('Dữ liệu đã thay đổi trong lúc tối ưu');
    await page.keyboard.press('Escape');
    jobMode = 'completed';
    await page.getByRole('button', { name: 'Tối ưu lịch', exact: true }).click();
    await dialog.getByRole('button', { name: 'Tìm phương án', exact: true }).click();
    await expect(dialog).toContainText('chưa chứng minh tối ưu');
    await dialog.getByRole('button', { name: 'Áp dụng vào bản nháp', exact: true }).click();
    await expect(dialog).toHaveCount(0);
    expect(writes.filter(w => w.path.endsWith('/publish'))).toHaveLength(2);
    expect(writes.filter(w => w.path.endsWith('/apply'))).toHaveLength(1);
    await page.locator('main nav[aria-label="Các bước lập lịch"]').getByRole('link', { name: 'Lịch làm việc', exact: true }).click();
    await expect(page.getByRole('heading', { name: 'Lịch làm việc.', exact: true })).toBeVisible();
    await page.locator('.shift-slots button').click();
    await expect(dialog.getByRole('button', { name: 'Gợi ý nhân viên', exact: true })).toBeVisible();
    await expect(dialog.getByRole('button', { name: 'Bỏ gán', exact: true })).toBeVisible();
    await page.keyboard.press('Escape');
    expect(employeePages).toContain(2);
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
    await page.screenshot({ path: new URL(`schedule-${width}.png`, dir).pathname.replace(/^\/(\w:)/, '$1'), fullPage: true });
    readOnly=true;await page.goto('http://localhost:5173/schedule');await expect(page.locator('main h1')).toBeVisible();
    await page.locator('.shift-slots button').click();await expect(dialog.getByRole('button',{name:'Gợi ý nhân viên',exact:true})).toHaveCount(0);await expect(dialog.getByRole('button',{name:'Bỏ gán',exact:true})).toHaveCount(0);await page.keyboard.press('Escape');
    await expect(page.getByRole('button',{name:'Công bố lịch',exact:true})).toHaveCount(0);
    expect(errors).toEqual([]);
    results.push({ width, threeRoutes: true, reviewReadonly: true, validationGate: true, staleSnapshotGate: true, publishRetry: true, solverStaleBlocked: true, feasiblePreview: true, applyOnlyDraft: true, all101Employees: true, manualActions: true, errors });
    await page.close();
  }
  await fs.writeFile(new URL('results.json', dir), JSON.stringify({ scope: 'Browser API fixtures; PG invariants tested independently', results }, null, 2));
  console.log(JSON.stringify(results));
} finally { await browser.close(); }
