import { createRequire } from 'node:module';
import fs from 'node:fs/promises';
const require = createRequire(new URL('../frontend/package.json', import.meta.url));
const { chromium, expect } = require('@playwright/test');
const dir = new URL('../docs/verification/payroll-sidebar-2026-11-18/', import.meta.url);
await fs.mkdir(dir, { recursive: true });
const browser = await chromium.launch({ channel: 'msedge', headless: true });
const results = [];
try {
 for (const width of [1440, 360]) {
  const page = await browser.newPage({ viewport: { width, height: 900 }, reducedMotion: 'reduce', serviceWorkers: 'block' });
  let role = 'owner', vouchers = [], kpis = [], failed = false, conflict = true;
  const errors = [], writes = [];
  page.on('pageerror', e => errors.push(e.message));
  const branch = { id: 'b', name: 'Cơ sở kiểm thử', active: true };
  await page.route('**/api/**', async route => {
   const r = route.request(), u = new URL(r.url()), p = u.pathname.replace('/api/v1', ''), method = r.method(), d = r.postData() ? r.postDataJSON() : null;
   let body = [], status = 200;
   if (p === '/auth/refresh') body = { access_token: 'fixture' };
   else if (p === '/me') body = { id: 'actor', name: 'Người kiểm thử', role, employee_id: role === 'employee' ? 'e' : null, can_manage_branch: role === 'owner', branch, mfa_enabled: true, mfa_verified: true };
   else if (p === '/branches') body = [branch];
   else if (p === '/employees') body = { items: [{ id: 'e', code: 'NV01', name: 'Nhân viên kiểm thử', active: true, has_account: true }], total: 1 };
   else if (p === '/payroll/eligible-incidents') body = [{ id: 'incident', title: 'Hồ sơ đã thống nhất', remaining_vnd: 50000 }];
   else if (p === '/payroll/vouchers' && method === 'GET') {
    if (failed) { status = 503; body = { message: 'Lỗi tải chứng từ kiểm thử' }; }
    else { const items = vouchers.filter(v => v.kind === u.searchParams.get('kind') && (role === 'owner' || v.kind === 'debit' || v.status === 'approved')); body = { items, total: items.length }; }
   } else if (p === '/payroll/vouchers' && method === 'POST') {
    expect(r.headers()['idempotency-key']).toBeTruthy(); writes.push(d);
    const amount = d.kind === 'insurance' ? d.social_employee_vnd + d.health_employee_vnd + d.unemployment_employee_vnd + d.pit_vnd : d.amount_vnd;
    body = { ...d, id: `v${vouchers.length}`, name: 'Nhân viên kiểm thử', amount_vnd: amount, employer_vnd: d.employer_vnd || 0, details: d, incident_title: d.incident_id ? 'Hồ sơ đã thống nhất' : null, assessment_score_bps: d.assessment_id ? 8800 : null, status: d.kind === 'debit' ? 'pending_employee' : 'draft', version: 1, period_closed: false, history: [], created_at: new Date().toISOString() }; vouchers.push(body); status = 201;
   } else if (/^\/payroll\/vouchers\/[^/]+\//.test(p)) {
    const v = vouchers.find(v => v.id === p.split('/')[3]), action = p.split('/')[4];
    if (action === 'approve' && conflict) { conflict = false; status = 409; body = { message: 'Chứng từ đã thay đổi, tải lại danh sách' }; }
    else { if (action === 'approve' && v.kind === 'insurance') expect(d.statutory_checked).toBe(true); if (action === 'approve' && v.kind === 'debit') expect(d.legal_basis_checked).toBe(true); v.status = { approve: 'approved', void: 'void', accept: 'acknowledged', dispute: 'rejected' }[action]; v.version++; v.history.push({ action, reason: d.reason, created_at: new Date().toISOString() }); body = v; }
   } else if (p === '/payroll/kpi' && method === 'GET') body = { items: kpis.filter(k => role === 'owner' || k.status === 'approved'), total: kpis.length };
   else if (p === '/payroll/kpi' && method === 'POST') { expect(r.headers()['idempotency-key']).toBeTruthy(); body = { ...d, id: 'kpi', name: 'Nhân viên kiểm thử', score_bps: 8800, version: 1, status: 'draft', history: [], created_at: new Date().toISOString() }; kpis.push(body); status = 201; }
   else if (p === '/payroll/kpi/kpi/approve') { kpis[0].status = 'approved'; kpis[0].version++; body = kpis[0]; }
   else if (p === '/payroll/company') body = { organization_name: 'Doanh nghiệp kiểm thử', month: u.searchParams.get('month'), approved_vnd: 70000, paid_vnd: 10000, remaining_vnd: 60000, items: [{ ...branch, draft_vnd: 30000, approved_vnd: 70000, paid_vnd: 10000, remaining_vnd: 60000, slips: 2 }] };
   else if (p === '/payroll' || p === '/payroll/outstanding') body = { items: [], total: 0 };
   await route.fulfill({ status, contentType: 'application/json', body: JSON.stringify(body) });
  });
  const dialog = page.getByRole('dialog');
  async function go(path, actor = 'owner') { role = actor; await page.goto(`http://localhost:5173/payroll/${path}`); await expect(page.locator('main h1')).toBeVisible(); }
  async function reason() { await dialog.getByLabel('Lý do quyết định').fill('Đã kiểm tra chứng từ và căn cứ cụ thể'); }
  async function approve(check) { await page.getByRole('button', { name: 'Duyệt phiếu', exact: true }).click(); await reason(); if(check) await dialog.getByRole('checkbox').check(); await dialog.getByRole('button', { name: 'Ghi nhận quyết định', exact: true }).click(); }
  async function create(kind, path) {
   await go(path); await page.getByRole('button', { name: 'Tạo phiếu', exact: true }).click();
   await dialog.getByLabel('Nhân viên', { exact: true }).selectOption('e');
   await dialog.getByLabel('Mã chứng từ', { exact: true }).fill(`CT-${kind}`);
   await dialog.getByLabel('Căn cứ và lý do').fill('Chứng từ được nhập và kiểm tra đầy đủ');
   if (kind === 'insurance') { await dialog.getByLabel('BHXH nhân viên · VND', { exact: true }).fill('1000'); await dialog.getByLabel('Phần doanh nghiệp chi trả (không trừ nhân viên) · VND', { exact: true }).fill('2000'); }
   else await dialog.getByLabel('Số tiền · VND', { exact: true }).fill('5000');
   if (kind === 'debit') await dialog.getByLabel('Hồ sơ bồi thường đã xác nhận').selectOption('incident');
   if (kind === 'performance') await dialog.getByLabel('Đánh giá KPI đã duyệt').selectOption('kpi');
   await dialog.getByRole('button', { name: 'Lưu phiếu', exact: true }).click(); await expect(dialog).toHaveCount(0);
  }
  await create('credit', 'credits'); await approve(false);
  await expect(dialog.getByRole('alert')).toContainText('tải lại');
  await dialog.getByRole('button', { name: 'Tải lại danh sách', exact: true }).click(); await expect(dialog).toHaveCount(0);
  await approve(false); await expect(dialog).toHaveCount(0); await expect(page.locator('main')).toContainText('Đã duyệt');
  await create('insurance', 'insurance'); await approve(true); await expect(dialog).toHaveCount(0);
  await go('kpi'); await page.getByRole('button', { name: 'Tạo đánh giá', exact: true }).click();
  await dialog.getByLabel('Nhân viên', { exact: true }).selectOption('e'); await dialog.getByLabel('Mã đánh giá').fill('KPI-01'); await dialog.getByLabel('Tên tiêu chí').fill('Hoàn thành công việc'); await dialog.getByLabel('Mục tiêu', { exact: true }).fill('100'); await dialog.getByLabel('Kết quả thực tế').fill('88');
  await dialog.getByRole('button', { name: 'Lưu đánh giá nháp', exact: true }).click(); await expect(dialog).toHaveCount(0);
  await page.getByRole('button', { name: 'Duyệt đánh giá', exact: true }).click(); await reason(); await dialog.getByRole('button', { name: 'Ghi nhận quyết định', exact: true }).click(); await expect(dialog).toHaveCount(0);
  await create('performance', 'performance'); await approve(false); await expect(dialog).toHaveCount(0);
  await create('debit', 'deductions'); await go('deductions', 'employee');
  await expect(page.getByRole('button', { name: 'Tạo phiếu', exact: true })).toHaveCount(0);
  await page.getByRole('button', { name: 'Xác nhận khoản thu hồi', exact: true }).click(); await reason(); await dialog.getByRole('button', { name: 'Ghi nhận quyết định', exact: true }).click(); await expect(dialog).toHaveCount(0);
  await go('deductions'); await approve(true); await expect(dialog).toHaveCount(0);
  failed = true; await go('credits'); await expect(page.locator('main').getByRole('alert')).toBeVisible(); failed = false; await page.getByRole('button', { name: 'Thử lại', exact: true }).click(); await expect(page.locator('main')).toContainText('CT-credit');
  await go('company'); await expect(page.locator('main')).toContainText('60.000');
  await go('outstanding'); await expect(page.locator('main h1')).toHaveText('Lương còn phải trả');
  if(width === 360) await page.getByRole('button', { name: 'Mở điều hướng', exact: true }).click();
  await expect(page.locator('#payroll-subnavigation a')).toHaveCount(8);
  await page.getByRole('link', { name: 'Phiếu cộng tiền', exact: true }).click();
  await expect(page.locator('main h1')).toHaveText('Phiếu cộng tiền');
  await expect(page.locator('main')).toContainText('CT-credit');
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  await page.screenshot({ path: new URL(`payroll-${width}.png`, dir).pathname.replace(/^\/(\w:)/, '$1'), fullPage: true });
  expect(errors).toEqual([]); results.push({ width, createApprove: true, staleRecovery: true, insuranceExplicit: true, kpiBonus: true, employeeAck: true, companyOutstanding: true, eightLinks: true, retry: true, errors }); await page.close();
 }
 await fs.writeFile(new URL('results.json', dir), JSON.stringify({ scope: 'Browser API fixtures; real PostgreSQL domain checks recorded separately', results }, null, 2)); console.log(JSON.stringify(results));
} finally { await browser.close(); }
