import { createRequire } from 'node:module';
import fs from 'node:fs/promises';
const require = createRequire(new URL('../frontend/package.json', import.meta.url));
const { chromium, expect } = require('@playwright/test');
const dir = new URL('../docs/verification/employee-sidebar-2026-11-18/', import.meta.url);
await fs.mkdir(dir, { recursive: true });
const browser = await chromium.launch({ channel: 'msedge', headless: true });
const results = [];
const base = { position: 'Phục vụ', active: true, weekly_minutes: 2400, target_minutes: 1440, version: 1, has_account: false, account_id: null, department_id: null, employment_status: 'unspecified', skills: [] };
try {
  for (const width of [1440, 360]) {
    const page = await browser.newPage({ viewport: { width, height: 900 }, reducedMotion: 'reduce', serviceWorkers: 'block' });
    let items = [{ ...base, id: 'new', code: 'NEW', name: 'Người cần mời' }, { ...base, id: 'account', code: 'ACCOUNT', name: 'Người đã đăng ký', has_account: true, skills: [{ skill_id: 'skill', level: 2 }] }, { ...base, id: 'archived', code: 'OLD', name: 'Người đã lưu trữ', active: false }];
    const writes = [], requests = [], errors = [];
    page.on('pageerror', error => errors.push(error.message));
    await page.route('**/api/**', async route => {
      const request = route.request(), u = new URL(request.url()), p = u.pathname.replace('/api/v1', '');
      const branch = { id: 'branch', name: 'Cơ sở kiểm thử', active: true };
      let body = [], status = 200;
      if (p === '/auth/refresh') body = { access_token: 'fixture' };
      else if (p === '/me') body = { id: 'owner', name: 'Chủ kiểm thử', role: 'owner', can_manage_branch: true, branch, mfa_enabled: true, mfa_verified: true };
      else if (p === '/branches') body = [branch];
      else if (p === '/skills') body = [{ id: 'skill', name: 'Phục vụ' }];
      else if (p === '/employees' && request.method() === 'GET') {
        requests.push(Object.fromEntries(u.searchParams));
        const filtered = items.filter(e => (!u.searchParams.has('active') || String(e.active) === u.searchParams.get('active')) && (!u.searchParams.has('has_account') || String(e.has_account) === u.searchParams.get('has_account')) && (!u.searchParams.get('skill_id') || e.skills.some(s => s.skill_id === u.searchParams.get('skill_id'))) && (!u.searchParams.get('q') || `${e.name} ${e.code}`.includes(u.searchParams.get('q'))));
        body = { items: filtered, total: filtered.length, page: 1 };
      } else if (/\/account-invitation$/.test(p)) {
        writes.push({ method: request.method(), path: p });
        body = request.method() === 'DELETE' ? { ok: true, revoked: 1 } : { invitation: 'LOCAL-FAKE-NOT-A-SECRET', expires_at: '2026-11-25T00:00:00Z' };
        status = request.method() === 'POST' ? 201 : 200;
      } else if (p === '/employees' && request.method() === 'POST') {
        const data = request.postDataJSON();
        body = { ...base, ...data, id: 'created' }; items.push(body); status = 201;
        writes.push({ method: 'POST', path: p });
      } else if (p.startsWith('/employees/') && request.method() === 'PATCH') {
        const data = request.postDataJSON(); const id = p.split('/').at(-1);
        items = items.map(e => e.id === id ? { ...e, ...data, version: e.version + 1 } : e);
        body = items.find(e => e.id === id); writes.push({ method: 'PATCH', path: p });
      } else if (p.startsWith('/employees/') && request.method() === 'DELETE') {
        const id = p.split('/').at(-1); items = items.map(e => e.id === id ? { ...e, active: false } : e);
        body = { ok: true }; writes.push({ method: 'DELETE', path: p });
      }
      await route.fulfill({ status, contentType: 'application/json', body: JSON.stringify(body) });
    });
    await page.goto('http://localhost:5173/employees');
    await expect(page.getByRole('heading', { name: 'Danh sách nhân viên', exact: true })).toBeVisible();
    await page.getByLabel('Trạng thái nhân viên').selectOption('false');
    await expect(page.locator('tbody tr')).toHaveCount(1);
    await expect(page.locator('tbody')).toContainText('Người đã lưu trữ');
    await page.getByLabel('Trạng thái nhân viên').selectOption('all');
    await page.getByLabel('Tài khoản nhân viên').selectOption('true');
    await expect(page.locator('tbody tr')).toHaveCount(1);
    await expect(page.locator('tbody')).toContainText('Người đã đăng ký');
    await page.getByLabel('Kỹ năng nhân viên').selectOption('skill');
    await expect(page.locator('tbody tr')).toHaveCount(1);
    expect(requests.at(-1)).toMatchObject({ has_account: 'true', skill_id: 'skill' });
    await page.getByLabel('Tài khoản nhân viên').selectOption('all');
    await page.getByLabel('Kỹ năng nhân viên').selectOption('');
    await page.getByLabel('Tìm nhân viên', { exact: true }).fill('NEW');
    await expect(page.locator('tbody tr')).toHaveCount(1);
    await page.getByLabel('Tìm nhân viên', { exact: true }).fill('');
    if (width === 360) await page.getByRole('button', { name: 'Mở điều hướng', exact: true }).click();
    const group = page.locator('.nav-group-toggle[aria-controls="employee-subnavigation"]');
    await expect(group).toHaveAttribute('aria-expanded', 'true');
    await group.click(); await expect(group).toHaveAttribute('aria-expanded', 'false');
    await group.click();
    await page.getByRole('link', { name: 'Mời nhân viên', exact: true }).click();
    await expect(page).toHaveURL(/\/employees\/invitations$/);
    await expect(page.getByRole('heading', { name: 'Mời nhân viên', exact: true })).toBeVisible();
    await expect(page.locator('tbody tr')).toHaveCount(1);
    expect(requests.at(-1)).toMatchObject({ active: 'true', has_account: 'false' });
    await page.getByRole('button', { name: 'Mời đăng ký Người cần mời', exact: true }).click();
    const dialog = page.getByRole('dialog');
    await dialog.getByRole('button', { name: 'Tạo mã mời', exact: true }).click();
    await expect(dialog.getByLabel('Mã mời (chỉ hiển thị trong lần tạo này)')).toHaveValue('LOCAL-FAKE-NOT-A-SECRET');
    await dialog.getByRole('button', { name: 'Thu hồi mã đã cấp', exact: true }).click();
    await dialog.getByRole('button', { name: 'Xác nhận thu hồi mã', exact: true }).click();
    await expect(dialog.getByRole('status')).toContainText('Đã thu hồi');
    await page.keyboard.press('Escape');
    await expect(dialog).toHaveCount(0);
    await page.getByRole('button', { name: 'Thêm nhân viên', exact: true }).click();
    await dialog.getByLabel('Mã nhân viên', { exact: true }).fill('NEW2');
    await dialog.getByLabel('Họ và tên', { exact: true }).fill('Nhân viên mới');
    await dialog.getByRole('button', { name: 'Tạo nhân viên', exact: true }).click();
    await expect(dialog).toHaveCount(0);
    await expect(page.locator('tbody tr')).toHaveCount(2);
    await page.getByRole('button', { name: 'Sửa Nhân viên mới', exact: true }).click();
    await dialog.getByLabel('Họ và tên', { exact: true }).fill('Tên đã sửa');
    await dialog.getByRole('button', { name: 'Lưu thay đổi', exact: true }).click();
    await expect(dialog).toHaveCount(0);
    await page.getByRole('button', { name: 'Lưu trữ Tên đã sửa', exact: true }).click();
    await dialog.getByRole('button', { name: 'Xác nhận lưu trữ', exact: true }).click();
    await expect(dialog).toHaveCount(0);
    await expect(page.locator('tbody tr')).toHaveCount(1);
    expect(writes.map(w => w.method)).toEqual(['POST', 'DELETE', 'POST', 'PATCH', 'DELETE']);
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
    await page.screenshot({ path: new URL(`employees-${width}.png`, dir).pathname.replace(/^\/(\w:)/, '$1'), fullPage: true });
    if (width === 360) await page.getByRole('button', { name: 'Mở điều hướng', exact: true }).click();
    await page.screenshot({ path: new URL(`sidebar-${width}.png`, dir).pathname.replace(/^\/(\w:)/, '$1') });
    expect(errors).toEqual([]);
    results.push({ width, submenu: true, filters: true, search: true, invitation: true, revoke: true, create: true, edit: true, archive: true, errors });
    await page.close();
  }
  await fs.writeFile(new URL('results.json', dir), JSON.stringify({ scope: 'Browser API fixtures, no operational DB writes', results }, null, 2));
  console.log(JSON.stringify(results));
} finally { await browser.close(); }
