import { createRequire } from 'node:module';
import fs from 'node:fs/promises';
const require = createRequire(new URL('../frontend/package.json', import.meta.url));
const { chromium, expect } = require('@playwright/test');
const dir = new URL('../docs/verification/payroll-policy-2026-11-18/', import.meta.url);
await fs.mkdir(dir, { recursive: true });
const browser = await chromium.launch({ channel: 'msedge', headless: true });
const kinds = ['fines','allowance','union','standard','factor','budget','hold','raises','staffing'];
const results = [];
try {
 for(const width of [1440,360]) {
  const page = await browser.newPage({ viewport: { width, height: 900 }, reducedMotion: 'reduce', serviceWorkers: 'block' });
  let policies = [], applied = 0, conflict = true, failed = false; const errors = [];
  page.on('pageerror', e => errors.push(e.message));
  await page.route('**/api/**', async route => {
   const r = route.request(), u = new URL(r.url()), p = u.pathname.replace('/api/v1',''), method = r.method(), d = r.postData() ? r.postDataJSON() : null; let status = 200, body = [];
   const branch = { id:'b', name:'Cơ sở kiểm chứng', active:true };
   if(p === '/auth/refresh') body = { access_token:'fixture' };
   else if(p === '/me') body = { id:'actor', name:'Chủ cơ sở kiểm chứng', role:'owner', can_manage_branch:true, branch, mfa_enabled:true, mfa_verified:true };
   else if(p === '/branches') body = [branch];
   else if(p === '/employees') body = { items:[{ id:'e', code:'NV01', name:'Nhân viên kiểm chứng', active:true, has_account:true }], total:1 };
   else if(p === '/payroll-policies' && method === 'GET') { if(failed) { status=503; body={message:'Lỗi tải cấu hình kiểm chứng'}; } else {
     const versions = policies.filter(i => i.kind === u.searchParams.get('kind')).reverse();
     const q = (u.searchParams.get('q') || '').toLocaleLowerCase('vi');
     const active = u.searchParams.get('active');
     const items = versions.filter(i =>
       (active === null || String(i.active) === active) &&
       [i.reference, i.reason, ...i.recipients.map(e => e.name)].some(value =>
         value.toLocaleLowerCase('vi').includes(q),
       ),
     );
     body = { items, has_more: false, latest: versions[0] ?? null };
   } }
   else if(p === '/payroll-policies' && method === 'POST') { expect(r.headers()['idempotency-key']).toBeTruthy(); body = { ...d, version:d.expected_version+1, id:`policy-${d.kind}-${d.expected_version+1}`, recipients:d.config.employee_ids ? [{id:'e',name:'Nhân viên kiểm chứng'}] : [], created_at:new Date().toISOString() }; policies.push(body); status=201; }
   else if(p.endsWith('/preview')) { const row=policies.find(i => i.id===p.split('/')[2]); body={policy_id:row.id,version:row.version,kind:row.kind,month:u.searchParams.get('month'),fingerprint:'a'.repeat(64),items:[{employee_id:'e',name:'Nhân viên kiểm chứng',before:row.kind==='raises'?30000:0,amount_vnd:row.kind==='raises'?33000:10000}]}; }
   else if(p.endsWith('/apply')) { if(conflict) {conflict=false;status=409;body={message:'Nguồn đã đổi; cần xem trước lại'};} else {applied++;body={results:[{id:'created'}],replayed:false};} }
   await route.fulfill({status,contentType:'application/json',body:JSON.stringify(body)});
  });
  const dialog=page.getByRole('dialog');
  for(const kind of kinds) {
   await page.goto(`http://localhost:5173/payroll-config/${kind}`); await expect(page.getByRole('heading',{name:'Chưa cấu hình',exact:true})).toBeVisible(); await page.getByRole('button',{name:'Tạo cấu hình',exact:true}).click();
   await dialog.getByLabel('Ngày hiệu lực',{exact:true}).fill('2030-01-01'); await dialog.getByRole('checkbox',{name:'Bật cấu hình từ ngày hiệu lực',exact:true}).check();
   await dialog.getByLabel('Mã căn cứ cấu hình').fill(`CFG-${kind}`); await dialog.getByLabel('Lý do cấu hình').fill('Căn cứ được kiểm tra và lưu cấu hình rõ ràng');
   if(['allowance','union','budget'].includes(kind)) await dialog.getByLabel('Số tiền VND',{exact:true}).fill('10000');
   if(['allowance','raises','union'].includes(kind)) await dialog.getByLabel('Thêm người nhận',{exact:true}).selectOption('e');
   if(kind==='raises') await dialog.getByLabel('Tỷ lệ tăng %').fill('10');
   if(kind==='standard') {await dialog.getByLabel('Số công chuẩn mỗi tháng').fill('26');await dialog.getByLabel('Giờ tham chiếu mỗi công').fill('8');}
   if(kind==='factor') await dialog.getByLabel('Hệ số tham chiếu').fill('1.2');
   if(['factor','union'].includes(kind)) await dialog.getByLabel('Tham chiếu thỏa thuận').fill('THOA-THUAN-01');
   if(['factor','union'].includes(kind)) await dialog.getByRole('checkbox',{name:/Áp dụng trong công thức lương/}).check();
   if(kind==='staffing') {await dialog.getByLabel('Chức vụ định biên').fill('Phục vụ');await dialog.getByLabel('Số người mục tiêu').fill('2');}
   await dialog.getByRole('button',{name:'Lưu phiên bản cấu hình',exact:true}).click();await expect(dialog).toHaveCount(0);await expect(page.locator('main')).toContainText(`CFG-${kind}`);
   if(['allowance','raises'].includes(kind)) {
    const before=applied; await page.getByLabel('Tháng xem trước').fill('2030-01');await page.getByRole('button',{name:'Xem trước đề xuất',exact:true}).click();await expect(dialog).toContainText('Nhân viên kiểm chứng');expect(applied).toBe(before);
    await dialog.getByRole('checkbox').check();await dialog.getByRole('button',{name:'Xác nhận thực hiện đề xuất',exact:true}).click();
    if(kind==='allowance') {await expect(dialog.getByRole('alert')).toContainText('xem trước lại');await dialog.getByRole('button',{name:'Đóng để xem trước lại',exact:true}).click();await page.getByRole('button',{name:'Xem trước đề xuất',exact:true}).click();await dialog.getByRole('checkbox').check();await dialog.getByRole('button',{name:'Xác nhận thực hiện đề xuất',exact:true}).click();}
    await expect(dialog).toHaveCount(0);expect(applied).toBe(before+1);await expect(page.getByRole('status')).toContainText('Đã ghi nhận 1');
   }
   expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);
  }
  await page.getByRole('button',{name:'Tạo phiên bản mới',exact:true}).click();await dialog.getByLabel('Lý do cấu hình').fill('Cập nhật mục tiêu theo phiên bản mới');await dialog.getByRole('checkbox',{name:'Bật cấu hình từ ngày hiệu lực',exact:true}).uncheck();await dialog.getByRole('button',{name:'Lưu phiên bản cấu hình',exact:true}).click();await expect(dialog).toHaveCount(0);await expect(page.locator('main')).toContainText('Phiên bản 2');
  failed=true;await page.reload();await expect(page.locator('main').getByRole('alert')).toBeVisible();failed=false;await page.getByRole('button',{name:'Thử lại',exact:true}).click();await expect(page.locator('main')).toContainText('Phiên bản 2');
  await page.screenshot({path:new URL(`policy-${width}.png`,dir).pathname.replace(/^\/(\w:)/,'$1'),fullPage:true});
  if(width===360) await page.getByRole('button',{name:'Mở điều hướng',exact:true}).click();await expect(page.locator('#payroll-config-subnavigation a')).toHaveCount(9);
  expect(errors).toEqual([]);results.push({width,nineConfigs:true,previewBeforeApply:true,staleRecovery:true,versionsDisable:true,errorRetry:true,nineLinks:true,errors});await page.close();
 }
 await fs.writeFile(new URL('results.json',dir),JSON.stringify({scope:'Browser API fixtures, separate PostgreSQL checks for constraints and execution',results},null,2));console.log(JSON.stringify(results));
}finally{await browser.close();}
