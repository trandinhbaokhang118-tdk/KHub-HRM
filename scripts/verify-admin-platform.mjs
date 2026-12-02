import {createRequire} from 'node:module';
import fs from 'node:fs/promises';
const require=createRequire(new URL('../frontend/package.json',import.meta.url));
const {chromium,expect}=require('@playwright/test');
const dir='docs/verification/admin-platform-2026-12-02';
await fs.mkdir(dir,{recursive:true});
const browser=await chromium.launch({channel:'msedge',headless:true});
const results=[];
try {for(const width of [390,1440]) {
 const page=await browser.newPage({viewport:{width,height:1000},reducedMotion:'reduce'});
 const errors=[];page.on('pageerror',e=>errors.push(e.message));
 let settings={version:0,homepage:{title:'Quản lý nhân sự tại KHub',subtitle:'Không gian làm việc cho chủ cơ sở và nhân viên.',accent:'blue'},backup:{retention_days:30,frequency:'daily',note:''},updated_at:null};
 let account={id:'employee',name:'Nhân viên kiểm thử',role:'employee',active:true,version:1,branch_name:'Cơ sở kiểm thử'};
 let changes=[],writes=0,fail=false;
 await page.route('**/api/**',async route=>{
  const req=route.request(),u=new URL(req.url()),p=u.pathname.replace('/api/v1','');let body=[],status=200;
  if(p==='/auth/refresh')body={access_token:'fixture'};
  else if(p==='/me')body={id:'admin',name:'Quản trị kiểm thử',role:'admin',mfa_enabled:true,mfa_verified:true,can_manage_branch:false,branch:{id:'branch',name:'KHub',revision:1}};
  else if(p==='/branches')body=[{id:'branch',name:'Cơ sở kiểm thử',address:'Địa chỉ kiểm thử',owner_name:'Chủ kiểm thử',active:true}];
  else if(p==='/organizations')body={items:[{id:'org',name:'Doanh nghiệp kiểm thử',owner_name:'Chủ kiểm thử',owner_active:true,branch_count:1,active:true}],total:1};
  else if(p==='/admin/overview')body={accounts:[{role:'admin',total:1,active:1,inactive:0},{role:'owner',total:1,active:1,inactive:0},{role:'employee',total:1,active:account.active?1:0,inactive:account.active?0:1}],generated_at:new Date().toISOString()};
  else if(p==='/admin/accounts')body={items:[account],total:1,page_size:30};
  else if(p.endsWith('/employee/status')){const d=req.postDataJSON();account={...account,active:d.active,version:account.version+1};changes.push({id:'change',active:d.active,reason:d.reason,actor_name:'Quản trị kiểm thử',created_at:new Date().toISOString()});body=account;writes++;}
  else if(p.endsWith('/employee/history'))body={items:changes,total:changes.length};
  else if(p==='/admin/backups')body={provider:{configured:false,reason:'local_provider_not_configured'},items:[]};
  else if(p==='/admin/capabilities')body={mfa_required:true,resources:[]};
  else if(p==='/admin/revenue')body={month:'2026-12',net_vnd:0,gross_vnd:0,reversed_vnd:0,total:0,items:[],page_size:30};
  else if(p==='/admin/settings/history')body={items:[]};
  else if(p==='/admin/settings'){if(req.method()==='PUT'){if(fail){status=409;body={message:'Cài đặt đã thay đổi. Tải lại trước khi lưu.'};}else{const d=req.postDataJSON();settings={...d,version:settings.version+1,updated_at:new Date().toISOString()};writes++;body=settings;}}else body=settings;}
  else if(p==='/admin/operations')body={database:{status:'ok',schema_version:'0055'},backup:{status:'unverified',last_verified_at:null},generated_at:new Date().toISOString()};
  else if(p==='/public/site-settings')body={homepage:settings.homepage};
  await route.fulfill({status,json:body});
 });
 await page.goto('http://localhost:5173/app');await expect(page.getByRole('heading',{name:'Toàn cảnh nền tảng'})).toBeVisible();
 const nav=async label=>{if(width<800)await page.getByRole('button',{name:'Mở điều hướng',exact:true}).click();await page.getByRole('navigation',{name:'Quản trị nền tảng'}).getByRole('button',{name:label,exact:true}).click();};
 await page.screenshot({path:`${dir}/overview-${width}.png`,fullPage:true});
 await nav('Tài khoản & người dùng');await page.getByRole('button',{name:'Khóa tài khoản',exact:true}).click();await page.getByLabel('Lý do thay đổi',{exact:true}).fill('Khóa theo yêu cầu kiểm thử');await page.getByRole('button',{name:'Xác nhận khóa tài khoản'}).click();await expect(page.getByRole('button',{name:'Mở tài khoản',exact:true})).toBeVisible();
 await page.getByRole('button',{name:'Lịch sử trạng thái Nhân viên kiểm thử',exact:true}).click();await expect(page.getByRole('dialog')).toContainText('Khóa theo yêu cầu kiểm thử');await page.keyboard.press('Escape');
 await nav('Giao diện trang chủ');await page.getByLabel('Chọn vùng chỉnh sửa').selectOption('hero');await page.getByLabel('Tiêu đề banner',{exact:true}).fill('Tiêu đề trang chủ đã cập nhật');await page.getByLabel('Lý do công bố').fill('Điều chỉnh nội dung trang chủ');await page.getByRole('button',{name:'Lưu & công bố'}).click();await expect(page.getByRole('status')).toContainText('Đã lưu và công bố');
 await nav('Cài đặt hệ thống');await expect(page.getByLabel('Tiêu đề chính')).toHaveValue('Tiêu đề trang chủ đã cập nhật');
 await page.getByLabel('Tiêu đề chính').fill('Bản chỉnh sửa cần giữ khi lỗi');await page.getByLabel('Lý do thay đổi',{exact:true}).fill('Kiểm tra xung đột cấu hình');fail=true;await page.getByRole('button',{name:'Lưu cài đặt'}).click();await expect(page.getByRole('alert')).toContainText('Cài đặt đã thay đổi');await expect(page.getByLabel('Tiêu đề chính')).toHaveValue('Bản chỉnh sửa cần giữ khi lỗi');fail=false;
 await page.getByRole('button',{name:'Bỏ bản đang sửa và tải cài đặt mới'}).click();await expect(page.getByLabel('Tiêu đề chính')).toHaveValue('Tiêu đề trang chủ đã cập nhật');
 await nav('Sao lưu & khôi phục');await expect(page.getByText('Chưa có bằng chứng sao lưu đã xác minh',{exact:true})).toBeVisible();await expect(page.getByLabel('Thời gian lưu (ngày)')).toHaveValue('30');
 await page.screenshot({path:`${dir}/backup-${width}.png`,fullPage:true});
 await nav('Dữ liệu & nhật ký');await expect(page.getByRole('heading',{name:'Lịch sử cài đặt nền tảng'})).toBeVisible();
 await nav('Bảo mật');await page.getByRole('button',{name:'Đổi mật khẩu',exact:true}).click();await expect(page.getByRole('button',{name:'Đổi mật khẩu',exact:true}).first()).toBeVisible();
 await page.goto('http://localhost:5173/');await expect(page.locator('.hrm-hero h1')).toHaveText('Tiêu đề trang chủ đã cập nhật');await expect(page.locator('.hrm-hero h1')).toHaveCSS('color','rgb(37, 99, 235)');
 await page.screenshot({path:`${dir}/homepage-${width}.png`});
 expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);expect(errors).toEqual([]);expect(writes).toBe(2);
 results.push({width,accountStatusAndHistory:'pass',settingsPersistenceAndConflict:'pass',backupTruthful:'pass',writes,errors});await page.close();
}await fs.writeFile(`${dir}/results.json`,JSON.stringify(results,null,2));console.log(JSON.stringify(results));}finally{await browser.close();}
