import { createRequire } from 'node:module';
import fs from 'node:fs/promises';
const require=createRequire(new URL('../frontend/package.json',import.meta.url));
const {chromium,expect}=require('@playwright/test');
const base=process.env.APP_BASE_URL||'http://localhost:5173';
const dir=new URL(`../docs/verification/settings-sidebar-2026-11-18/${process.env.APP_BASE_URL?'production':'source'}/`,import.meta.url);await fs.mkdir(dir,{recursive:true});
const browser=await chromium.launch({channel:'msedge',headless:true});const results=[];
try{for(const width of [1440,360]){
 const page=await browser.newPage({viewport:{width,height:1000},reducedMotion:'reduce',serviceWorkers:'block'});let role='owner',mfa=false,revision=1,rest=480,failedAudit=false,permissions=[];const writes=[],errors=[];page.on('pageerror',e=>errors.push(e.message));
 await page.route('**/api/**',async route=>{
  const r=route.request(),u=new URL(r.url()),p=u.pathname.replace('/api/v1',''),method=r.method(),d=r.postData()?r.postDataJSON():null;let status=200,body=[];
  const branch={id:'b',name:'Cơ sở kiểm chứng',active:true,revision,rest_minutes:rest,daily_minutes:480,demo:false};
  if(p==='/auth/refresh')body={access_token:'fixture'};
  else if(p==='/me')body={id:'actor',name:'Người kiểm chứng',role,permissions,employee_id:role==='employee'?'e':null,can_manage_branch:role==='owner'||permissions.length>0,branch,mfa_enabled:mfa,mfa_verified:mfa};
  else if(p==='/branches')body=[branch];
  else if(p==='/settings-snapshot')body={policy:{revision,rest_minutes:rest,daily_minutes:480},registration:permissions.includes('registration.manage')?{id:'p',revision:1,deadline:'2026-12-01T00:00:00Z',registration_open:true}:null};
  else if(p==='/periods/p'&&method==='PATCH'){writes.push(d);body={revision:2};}
  else if(p==='/policy'&&method==='PUT'){writes.push(d);if(d.revision!==revision){status=409;body={message:'Dữ liệu đã thay đổi. Tải lại cấu hình trước khi lưu.'};}else{rest=d.rest_minutes;revision++;body={ok:true,revision,rest_minutes:rest,daily_minutes:d.daily_minutes};}}
  else if(p==='/auth/mfa/setup')body={image:'data:image/svg+xml;base64,'+Buffer.from('<svg xmlns="http://www.w3.org/2000/svg" width="240" height="240"><rect width="240" height="240" fill="#eee"/></svg>').toString('base64'),secret:'FIXTURE-NOT-A-REAL-SEED'};
  else if(p==='/auth/mfa/confirm'){expect(d.otp).toBe('123456');mfa=true;body={recovery_codes:['fixture-one-time-code']};}
  else if(p==='/audit'){if(failedAudit){status=503;body={message:'Lỗi tải lịch sử kiểm chứng'};}else body=[{id:'a',action:'policy.update',actor:'Chủ cơ sở',created_at:'2026-11-18T00:00:00Z'}];}
  await route.fulfill({status,contentType:'application/json',body:JSON.stringify(body)});
 });
 await page.goto(`${base}/settings`);await expect(page.getByRole('button',{name:'Lưu chính sách',exact:true})).toBeEnabled();
 await page.getByLabel('Nghỉ tối thiểu giữa hai ca (giờ)',{exact:true}).fill('9');
 // Another actor changes the branch before a global refresh caused by MFA.
 revision=2;rest=600;
 await page.getByLabel('Mật khẩu xác nhận MFA',{exact:true}).fill('fixture-password-confirm');await page.getByRole('button',{name:'Thiết lập MFA',exact:true}).click();await page.getByLabel('Mã từ ứng dụng xác thực',{exact:true}).fill('123456');await page.getByRole('button',{name:'Xác nhận bật MFA',exact:true}).click();
 const dialog=page.getByRole('dialog');await expect(dialog).toContainText('Lưu mã khôi phục MFA');await dialog.getByRole('button',{name:'Đóng',exact:true}).click();await expect(dialog).toHaveCount(0);await expect(page.locator('main')).toContainText('Đã bật MFA');
 await expect(page.getByLabel('Nghỉ tối thiểu giữa hai ca (giờ)',{exact:true})).toHaveValue('9');await page.getByRole('button',{name:'Lưu chính sách',exact:true}).click();await expect(page.locator('main').getByRole('alert')).toContainText('Tải lại cấu hình');expect(writes[0].revision).toBe(1);
 await page.getByRole('button',{name:'Tải lại cấu hình',exact:true}).click();await expect(page.getByLabel('Nghỉ tối thiểu giữa hai ca (giờ)',{exact:true})).toHaveValue('10');await expect(page.locator('main').getByRole('alert')).toHaveCount(0);
 await page.getByLabel('Nghỉ tối thiểu giữa hai ca (giờ)',{exact:true}).fill('11');await page.getByRole('button',{name:'Lưu chính sách',exact:true}).click();await expect(page.locator('main')).toContainText('Đã lưu chính sách.');expect(writes[1].revision).toBe(2);expect(rest).toBe(660);
 failedAudit=true;await page.getByRole('button',{name:'Tải lại cấu hình',exact:true}).click();await expect(page.locator('main').getByRole('alert')).toContainText('Lỗi tải lịch sử');failedAudit=false;await page.getByRole('button',{name:'Thử lại',exact:true}).click();await expect(page.locator('main').getByRole('alert')).toHaveCount(0);
 if(width===360)await page.getByRole('button',{name:'Mở điều hướng',exact:true}).click();
 const labels=await page.locator('.sidebar > nav').first().locator(':scope > a, :scope > .sidebar-group > button').allTextContents();
 expect(labels.map(s=>s.trim())).toEqual(['Tổng quan','Yêu cầu chờ duyệt','Nhân viên','Tuyển dụng','Hợp đồng','Lịch làm việc','Bảng chấm công','Công việc','Truyền thông nội bộ','Lương','Báo cáo','Cấu hình tính lương','Danh mục']);
 await expect(page.locator('.sidebar-bottom').getByRole('link',{name:'Cài đặt',exact:true})).toHaveCount(1);
 for(const group of await page.locator('.sidebar .nav-group-toggle').all()){if(await group.getAttribute('aria-expanded')==='false')await group.click();}
 expect(await page.locator('.sidebar .nav-group-children a').count()).toBe(51);
 await page.evaluate(()=>{window.scrollTo(0,0);document.querySelector('.sidebar').scrollTop=0;});
 await page.screenshot({path:new URL(`sidebar-${width}.png`,dir).pathname.replace(/^\/(\w:)/,'$1'),fullPage:false});
 await page.locator('.sidebar-bottom').getByRole('link',{name:'Cài đặt',exact:true}).click();await expect(page.locator('.sidebar')).not.toHaveClass(/open/);
 expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);
 await page.screenshot({path:new URL(`settings-${width}.png`,dir).pathname.replace(/^\/(\w:)/,'$1'),fullPage:true});
 role='employee';mfa=false;await page.goto(`${base}/settings`);await expect(page.getByRole('button',{name:'Thiết lập MFA',exact:true})).toBeVisible();await expect(page.getByRole('button',{name:'Lưu chính sách',exact:true})).toHaveCount(0);await expect(page.getByRole('heading',{name:'Lịch sử thao tác',exact:true})).toHaveCount(0);
 permissions=['registration.manage','schedule.read','employees.read','audit.read'];await page.goto(`${base}/settings`);
 await expect(page.getByRole('button',{name:'Lưu chính sách',exact:true})).toHaveCount(0);
 await expect(page.getByRole('button',{name:'Thêm kỹ năng',exact:true})).toHaveCount(0);
 await expect(page.getByRole('heading',{name:'Lịch sử thao tác',exact:true})).toBeVisible();
 await page.getByRole('button',{name:'Cập nhật đợt đăng ký',exact:true}).click();expect(writes.at(-1).revision).toBe(1);
 expect(errors).toEqual([]);results.push({width,mfaOwnerEmployee:true,policyCapturedRevision:true,staleReload:true,auditRetry:true,fourteenGroups:true,sidebarOrder:true,roleScoped:true,delegatedRegistration:true,delegatedAudit:true,errors});await page.close();
}await fs.writeFile(new URL('results.json',dir),JSON.stringify({scope:`Browser API fixtures against ${base}; PostgreSQL security checks separate`,results},null,2));console.log(JSON.stringify(results));}finally{await browser.close();}
