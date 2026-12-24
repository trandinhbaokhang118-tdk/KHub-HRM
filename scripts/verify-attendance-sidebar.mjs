import { createRequire } from 'node:module';
import fs from 'node:fs/promises';
const require = createRequire(new URL('../frontend/package.json', import.meta.url));
const { chromium, expect } = require('@playwright/test');
const dir = new URL('../docs/verification/attendance-sidebar-2026-11-18/', import.meta.url);
await fs.mkdir(dir, { recursive: true });
const browser = await chromium.launch({ channel: 'msedge', headless: true });
const results = [];
try {
  for (const width of [1440, 360]) {
    const page = await browser.newPage({ viewport: { width, height: 900 }, reducedMotion: 'reduce', serviceWorkers: 'block', acceptDownloads: true });
    let role = 'employee', correction = null, failed = false;
    const errors = [], writes = [];
    page.on('pageerror', error => errors.push(error.message));
    await page.route('**/api/**', async route => {
      const request = route.request(), u = new URL(request.url()), p = u.pathname.replace('/api/v1', ''), method = request.method();
      const data = request.postData() ? request.postDataJSON() : null;
      const branch = { id: 'branch', name: 'Cơ sở kiểm thử', active: true };
      let body = [], status = 200;
      if (p === '/auth/refresh') body = { access_token: 'fixture' };
      else if (p === '/me') body = { id: 'actor', name: 'Người kiểm thử', role, employee_id: role === 'employee' ? 'e' : null, can_manage_branch: role === 'owner', branch, mfa_enabled: true, mfa_verified: true };
      else if (p === '/branches') body = [branch];
      else if (p === '/attendance/corrections' && method === 'POST') { correction = { id: 'correction', employee_id: 'e', name: ' =SUM(1,1)', code: 'QA', version: 1, status: 'pending', seconds: 10800, ...data, history: [{ action: 'requested', actor: 'Nhân viên kiểm thử', reason: data.reason, created_at: '2026-11-18T01:00:00Z' }] }; body = correction; status = 201; }
      else if (p === '/attendance/corrections' && method === 'GET') {
        const month = u.searchParams.get('month'), filter = u.searchParams.get('status');
        const list = correction && ['2025-01','2025-02'].includes(month) && (filter === 'all' || correction.status === filter) ? [correction] : [];
        body = { items: list, total: list.length };
      } else if (p === '/attendance/corrections/correction/approve') { correction = { ...correction, status: 'approved', version: 2, history: [...correction.history, { action: 'approve', actor: 'Chủ kiểm thử', reason: data.reason, created_at: '2026-11-18T01:00:00Z' }] }; body = correction; }
      else if (p === '/attendance/work') {
        if (failed) { status = 503; body = { message: 'Lỗi tải công kiểm thử' }; }
        else { const month = u.searchParams.get('month'), seconds = correction?.status === 'approved' ? month === '2025-01' ? 3600 : month === '2025-02' ? 7200 : 0 : 0; body = { month, seconds, days: seconds ? [{ employee_id: 'e', name: ' =SUM(1,1)', day: month === '2025-01' ? '2025-01-31' : '2025-02-01', seconds }] : [], source: 'approved_manual_exceptions' }; }
      }
      if (method === 'POST' && !p.startsWith('/auth/')) writes.push({ path: p, body: data });
      await route.fulfill({ status, contentType: 'application/json', body: JSON.stringify(body) });
    });
    const dialog = page.getByRole('dialog');
    await page.goto('http://localhost:5173/attendance');
    await page.getByRole('button', { name: 'Đề nghị bổ sung công', exact: true }).click();
    await dialog.getByLabel('Ngày · Bắt đầu làm thực tế', { exact: true }).fill('2025-01-31');
    await dialog.getByLabel('Bắt đầu làm thực tế', { exact: true }).fill('11:00');
    await dialog.getByLabel('AM/PM · Bắt đầu làm thực tế').selectOption('PM');
    await dialog.getByLabel('Ngày · Kết thúc làm thực tế').fill('2025-02-01');
    await dialog.getByLabel('Kết thúc làm thực tế', { exact: true }).fill('02:00');
    await dialog.getByLabel('Lý do và căn cứ kiểm tra').fill('Ca làm qua đêm đã có người chứng kiến');
    await dialog.getByRole('button', { name: 'Gửi yêu cầu kiểm tra', exact: true }).click();
    await expect(dialog).toHaveCount(0);
    await expect(page.getByLabel('Tháng công', { exact: true })).toHaveValue('2025-01');
    await expect(page.getByRole('button', { name: 'Hủy yêu cầu', exact: true })).toBeVisible();
    await expect(page.getByRole('button', { name: 'Kiểm tra và duyệt', exact: true })).toHaveCount(0);
    role = 'owner'; await page.goto('http://localhost:5173/attendance');
    await page.getByLabel('Tháng công', { exact: true }).fill('2025-01');
    await page.getByRole('button', { name: 'Kiểm tra và duyệt', exact: true }).click();
    await dialog.getByLabel('Lý do quyết định và căn cứ').fill('Đã đối chiếu ca thực và người chứng kiến');
    await dialog.getByRole('button', { name: 'Duyệt công', exact: true }).click();
    await expect(dialog).toHaveCount(0);
    await expect(page.locator('table tbody')).toContainText('1 giờ');
    await page.getByLabel('Trạng thái công', { exact: true }).selectOption('approved');
    await page.getByRole('button', { name: 'Lịch sử', exact: true }).click();
    await expect(dialog).toContainText('Chủ kiểm thử');
    await page.keyboard.press('Escape');
    await page.getByLabel('Lọc công theo tên nhân viên').fill('không khớp');
    await expect(page.getByRole('button', { name: 'Xuất bảng công CSV', exact: true })).toBeDisabled();
    await page.getByLabel('Lọc công theo tên nhân viên').fill('=SUM');
    const downloadPromise = page.waitForEvent('download');
    await page.getByRole('button', { name: 'Xuất bảng công CSV', exact: true }).click();
    const download = await downloadPromise, filename = new URL(`approved-work-${width}.csv`, dir).pathname.replace(/^\/(\w:)/, '$1');
    await download.saveAs(filename);
    const csv = await fs.readFile(filename, 'utf8');
    expect(csv).toContain(`"' =SUM(1,1)"`);
    expect(csv).toContain('"3600"');
    expect(csv).toContain('Công điều chỉnh đã duyệt');
    await page.getByLabel('Tháng công', { exact: true }).fill('2025-02');
    await expect(page.locator('table tbody')).toContainText('2 giờ');
    failed = true; await page.getByRole('button', { name: 'Tải lại bảng công', exact: true }).click();
    await expect(page.locator('main').getByRole('alert')).toContainText('Lỗi tải công kiểm thử');
    failed = false; await page.getByRole('button', { name: 'Thử lại', exact: true }).click();
    await expect(page.locator('table tbody')).toContainText('2 giờ');
    await page.getByLabel('Tháng công', { exact: true }).fill('');
    await expect(page.getByRole('heading', { name: 'Chọn tháng chấm công', exact: true })).toBeVisible();
    await expect(page.getByRole('button', { name: 'Xuất bảng công CSV', exact: true })).toBeDisabled();
    role = 'employee'; await page.goto('http://localhost:5173/attendance');
    await page.getByLabel('Tháng công', { exact: true }).fill('2025-02');
    await expect(page.locator('table tbody')).toContainText('2 giờ');
    await expect(page.getByLabel('Lọc công theo tên nhân viên')).toHaveCount(0);
    expect(writes.map(w => w.path)).toEqual(['/attendance/corrections','/attendance/corrections/correction/approve']);
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
    await page.screenshot({ path: new URL(`attendance-${width}.png`, dir).pathname.replace(/^\/(\w:)/, '$1'), fullPage: true });
    expect(errors).toEqual([]);
    results.push({ width, requestPastMonth: true, selfCannotApprove: true, ownerApprove: true, history: true, monthSplit: true, filters: true, csvExactSeconds: true, csvFormulaEscaped: true, retry: true, emptyMonth: true, employeeOwnView: true, errors });
    await page.close();
  }
  await fs.writeFile(new URL('results.json', dir), JSON.stringify({ scope: 'Browser fixtures; PG month/scope/race tested independently; no provider verification', results }, null, 2));
  console.log(JSON.stringify(results));
} finally { await browser.close(); }
