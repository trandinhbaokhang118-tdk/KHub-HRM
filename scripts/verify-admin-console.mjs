import {createRequire} from 'node:module';
import fs from 'node:fs/promises';
const require=createRequire(new URL('../frontend/package.json',import.meta.url));
const {chromium,expect}=require('@playwright/test');
const dir=new URL('../docs/verification/admin-console-2026-11-23/',import.meta.url);await fs.mkdir(dir,{recursive:true});
const browser=await chromium.launch({channel:'msedge',headless:true});const results=[];
try {
 for(const width of [1440,390]) {
  const page=await browser.newPage({viewport:{width,height:1000},reducedMotion:'reduce',serviceWorkers:'block'});const errors=[],requests=[];page.on('pageerror',e=>errors.push(e.message));page.on('request',r=>{if(r.url().includes('/api/'))requests.push(r.url());});
  await page.goto('http://localhost:5173/admin-design.html');await expect(page.getByRole('heading',{name:'Toàn cảnh nền tảng'})).toBeVisible();
  const overflow=await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth);expect(overflow).toBe(false);
  await page.screenshot({path:new URL(`overview-${width}.png`,dir).pathname.replace(/^\/([A-Za-z]:)/,'$1'),fullPage:true});
  async function nav(label) {if(width<800)await page.getByRole('button',{name:'Mở điều hướng',exact:true}).click();await page.getByRole('navigation',{name:'Quản trị nền tảng'}).getByRole('button',{name:label,exact:true}).click();}
  await nav('Cơ sở');await page.getByRole('textbox',{name:'Tìm kiếm danh mục'}).fill('Mộc');expect(await page.locator('.ac-table tbody tr').count()).toBe(12);
  await page.getByRole('combobox',{name:'Lọc trạng thái'}).selectOption('paused');await expect(page.getByText('Không có kết quả phù hợp')).toBeVisible();
  await page.getByRole('button',{name:'Xóa bộ lọc'}).click();expect(await page.locator('.ac-table tbody tr').count()).toBe(41);
  await page.getByRole('button',{name:'Chi tiết Mộc Coffee · Nguyễn Huệ',exact:true}).click();await expect(page.getByRole('dialog')).toBeVisible();await page.keyboard.press('Escape');await expect(page.getByRole('dialog')).toHaveCount(0);
  await page.getByRole('combobox',{name:'Lọc trạng thái'}).selectOption('paused');const download=page.waitForEvent('download');await page.getByRole('button',{name:'Xuất dữ liệu'}).click();const file=await download;const csv=await fs.readFile(await file.path(),'utf8');expect(csv.split('\r\n').length).toBe(5);await expect(page.getByRole('status')).toContainText('4 bản ghi');
  await nav('Vai trò & quyền hạn');await page.getByRole('button',{name:/EMPLOYEE/}).click();await expect(page.getByRole('heading',{name:'Nhân viên · Cá nhân / được giao'})).toBeVisible();
  await page.screenshot({path:new URL(`roles-${width}.png`,dir).pathname.replace(/^\/([A-Za-z]:)/,'$1'),fullPage:true});
  await nav('Báo cáo & phân tích');await expect(page.getByRole('heading',{name:'Báo cáo theo phạm vi dữ liệu'})).toBeVisible();
  await nav('Bảo mật');await expect(page.getByRole('heading',{name:'Xác thực hai bước'})).toBeVisible();
  expect(errors).toEqual([]);expect(requests).toEqual([]);results.push({width,preview:true,overflow,errors,apiRequests:requests.length,filter:'pass',detailEscape:'pass',csv:'4 filtered rows',roles:'pass',reports:'pass'});await page.close();
 }
 const page=await browser.newPage({viewport:{width:1440,height:1000},serviceWorkers:'block'});let verified=false,fail=false,privateReads=0;const unexpected=[];
 await page.route('**/api/**',async route=>{const p=new URL(route.request().url()).pathname.replace('/api/v1','');let body=[],status=200;
 if(p==='/auth/refresh')body={access_token:'design-test-session'};
 else if(p==='/me')body={id:'administrator',name:'Quản trị KHub',role:'admin',mfa_enabled:true,mfa_verified:verified,can_manage_branch:false,employee_id:null,branch:{id:'b',name:'Nền tảng',revision:1,demo:false,rest_minutes:660,daily_minutes:480}};
 else if(p==='/branches'||p==='/organizations'){privateReads++;if(fail){status=503;body={message:'Không thể kết nối dữ liệu.'};}else body=p==='/branches'?[]:{items:[],total:0};}
 else if(p==='/admin/overview'){privateReads++;body={accounts:[],totals:{accounts:0,organizations:0,branches:0},generated_at:new Date().toISOString()};}
 else if(p==='/public/site-settings')body={homepage:{title:'Quản lý nhân sự KHub',subtitle:'Không gian làm việc cho cả đội ngũ',accent:'blue'}};
 else if(!['/public/platform-stats','/public/stats','/public/metrics'].includes(p))unexpected.push(p);
 await route.fulfill({status,contentType:'application/json',body:JSON.stringify(body)});});
 await page.goto('http://localhost:5173/app');await expect(page.getByRole('heading',{name:'Bảo mật quản trị KHub'})).toBeVisible();expect(privateReads).toBe(0);
 verified=true;await page.reload();await expect(page.getByRole('heading',{name:'Toàn cảnh nền tảng'})).toBeVisible();await expect(page.getByText('Chưa có doanh nghiệp để hiển thị.')).toBeVisible();
 fail=true;await page.reload();await expect(page.getByRole('heading',{name:'Không thể tải dữ liệu quản trị'})).toBeVisible();fail=false;await page.getByRole('button',{name:/Thử lại|Tải lại/}).first().click();await expect(page.getByRole('heading',{name:'Toàn cảnh nền tảng'})).toBeVisible();
 results.push({liveAdapter:true,mfaGate:'pass: zero private reads before verification',empty:'pass',errorRetry:'pass',unexpectedRequests:unexpected});await page.close();
 await fs.writeFile(new URL('results.json',dir),JSON.stringify(results,null,2));console.log(JSON.stringify(results));
} catch(error) {await fs.writeFile(new URL('failed.json',dir),JSON.stringify({error:String(error),results},null,2));throw error;} finally {await browser.close();}
