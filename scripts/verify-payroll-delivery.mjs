import {createRequire} from 'node:module';
import fs from 'node:fs/promises';
const require=createRequire(new URL('../frontend/package.json',import.meta.url));
const {chromium,expect}=require('@playwright/test');
const dir='docs/verification/payroll-delivery-2026-11-30';await fs.mkdir(dir,{recursive:true});
const browser=await chromium.launch({channel:'msedge',headless:true});const results=[];
try{for(const width of [1440,360]){
 const page=await browser.newPage({viewport:{width,height:900},serviceWorkers:'block',reducedMotion:'reduce'});const errors=[];page.on('pageerror',e=>errors.push(e.message));let paid=false,role='owner',sent=false,confirmed=false;const writes=[];
 const slip={id:'p1',employee_id:'e',name:'Nhân viên kiểm thử',month:'2026-11',status:'approved',version:2,total_vnd:300000,paid_vnd:0,remaining_vnd:300000,snapshot:{seconds:36000,days:[]}};
 await page.route('**/api/**',async route=>{const r=route.request(),u=new URL(r.url()),p=u.pathname.replace('/api/v1','');let body=[],status=200;
 if(p==='/auth/refresh')body={access_token:'fixture'};
 else if(p==='/me')body={id:'actor',name:'Người kiểm thử',role,employee_id:role==='employee'?'e':null,can_manage_branch:role==='owner',branch:{id:'b',name:'KHub Coffee · Nguyễn Huệ',active:true},mfa_enabled:true,mfa_verified:true};
 else if(p==='/branches')body=[{id:'b',name:'KHub Coffee · Nguyễn Huệ',active:true}];
 else if(p==='/payroll/access')body={enabled:paid,plan_name:paid?'KH10':'Gói miễn phí'};
 else if(p==='/payroll')body={items:[slip],total:1};
 else if(p==='/payroll/deliveries/send'){writes.push(r.postDataJSON());sent=true;body={sent:1};}
 else if(p==='/payroll/deliveries')body=sent?[{id:'d1',notification_id:'n1',status:confirmed?'confirmed':'sent',deadline:'2030-12-01T03:00:00Z',note:'Kiểm tra phiếu lương',payroll:slip}]:[];
 else if(p==='/payroll/deliveries/d1/confirm'){confirmed=true;body={status:'confirmed'};}
 else if(p==='/notifications')body=sent?[{id:'n1',message:'Phiếu lương tháng 2026-11 đã được gửi.',read:confirmed,created_at:'2026-11-30T03:00:00Z'}]:[];
 else if(p==='/employees')body={items:[],total:0};
 await route.fulfill({status,contentType:'application/json',body:JSON.stringify(body)});});
 await page.goto('http://localhost:5173/payroll?month=2026-11');
 const branchFilter=page.getByLabel('Chi nhánh bảng lương');expect(await branchFilter.evaluate(e=>getComputedStyle(e).fontSize)).toBe('14px');expect(await branchFilter.evaluate(e=>getComputedStyle(e).whiteSpace)).toBe('nowrap');await page.screenshot({path:`${dir}/filter-${width}.png`,fullPage:true});
 await page.getByRole('button',{name:'Tính lại lương',exact:true}).click();await expect(page.getByRole('dialog')).toContainText('Cần nâng cấp gói dịch vụ');await expect(page.getByRole('link',{name:'Nâng cấp gói'})).toHaveAttribute('href','/branches/b/subscription');await page.screenshot({path:`${dir}/upgrade-${width}.png`,fullPage:true});await page.getByRole('button',{name:'Để sau',exact:true}).click();
 await page.getByRole('button',{name:'Thao tác',exact:true}).click();await expect(page.locator('.payroll-action-list button')).toHaveCount(6);await page.getByRole('button',{name:'Gửi phiếu lương',exact:true}).click();await expect(page.getByRole('dialog')).toContainText('Thời hạn xác nhận');await page.getByLabel('Ghi chú',{exact:true}).fill('Kiểm tra phiếu lương');await page.screenshot({path:`${dir}/send-${width}.png`,fullPage:true});await page.getByRole('button',{name:'Gửi',exact:true}).click();await expect(page.getByRole('status')).toContainText('Đã gửi 1 phiếu');await page.getByRole('button',{name:'Đóng',exact:true}).last().click();expect(writes.length).toBe(1);expect(writes[0].month).toBe('2026-11');expect(writes[0].deadline).toMatch(/Z$/);
 role='employee';await page.goto('http://localhost:5173/notifications');await expect(page.getByRole('heading',{name:'Phiếu lương tháng 2026-11'})).toBeVisible();await page.getByRole('button',{name:'Xác nhận đã kiểm tra phiếu lương',exact:true}).click();await expect(page.getByRole('status')).toContainText('Đã xác nhận');await page.screenshot({path:`${dir}/confirmed-${width}.png`,fullPage:true});expect(errors).toEqual([]);expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);results.push({width,upgrade:true,sixActions:true,send:true,employeeConfirmation:true,pageErrors:errors});await page.close();
}}finally{await browser.close();}await fs.writeFile(`${dir}/results.json`,JSON.stringify({scope:'Real UI with API fixtures; backend verified separately',results},null,2));console.log(JSON.stringify(results));
