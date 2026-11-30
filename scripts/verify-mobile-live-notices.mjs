import {createRequire} from 'node:module';import fs from 'node:fs/promises';
const require=createRequire(new URL('../frontend/package.json',import.meta.url));const {chromium,expect}=require('@playwright/test');
const dir='docs/verification/mobile-live-notices-2026-11-30';await fs.mkdir(dir,{recursive:true});const browser=await chromium.launch({channel:'msedge',headless:true});const results=[];
try{for(const width of [390,1440]){
 const page=await browser.newPage({viewport:{width,height:844},reducedMotion:'reduce'});const errors=[];page.on('pageerror',e=>errors.push(e.message));
 const now=Date.parse('2026-11-30T01:00:00Z');await page.clock.install({time:new Date(now)});
 const branch={id:'fixture',name:'KHub kiểm thử',active:true};let notices=[{id:'old',message:'Thông báo cũ',read:false,created_at:'2026-01-01T00:00:00Z'}];let schedule=[];
 await page.route('**/api/**',route=>{const p=new URL(route.request().url()).pathname.replace('/api/v1','');let body=[];
 if(p==='/auth/refresh')body={access_token:'fixture'};else if(p==='/me')body={id:'employee',name:'Nhân viên kiểm thử',role:'employee',employee_id:'emp',can_manage_branch:false,mfa_enabled:false,branch};else if(p==='/branches')body=[branch];else if(p==='/notifications')body=notices;else if(p==='/me/schedule')body=schedule;else if(p==='/notifications/devices/status')body={android:false,ios:false};
 return route.fulfill({json:body});});
 await page.goto('http://127.0.0.1:5173/notifications');await expect(page.getByRole('heading',{name:'Thông báo của bạn'})).toBeVisible();await expect(page.locator('.mobile-live-notice')).toHaveCount(0);
 notices.push({id:'approved',message:'[KHub] Quản lý vừa duyệt yêu cầu thay đổi hồ sơ của bạn.',read:false,created_at:new Date(now).toISOString()});
 await page.clock.runFor(10_100);await expect(page.locator('.mobile-live-notice')).toContainText('Hồ sơ nhân viên thay đổi');await expect(page.locator('.mobile-live-notice')).toContainText('vừa duyệt');await page.screenshot({path:`${dir}/profile-${width}.png`,fullPage:false});
 await page.getByRole('button',{name:'Đóng thông báo nổi'}).click();await page.clock.runFor(10_100);await expect(page.locator('.mobile-live-notice')).toHaveCount(0);
 const current=await page.evaluate(()=>Date.now());schedule=[{assignment_id:'published-1',requirement_id:'requirement',shift:{id:'shift',label:'Sáng',start_at:new Date(current+10_000).toISOString(),end_at:new Date(current+4*3600_000).toISOString()}}];
 await page.clock.runFor(20_100);await expect(page.locator('.mobile-live-notice')).toContainText('Đến giờ làm việc');await page.screenshot({path:`${dir}/shift-${width}.png`,fullPage:false});
 await page.locator('.mobile-live-notice-content').click();await expect(page).toHaveURL(/my-schedule/);await expect(page.locator('.mobile-live-notice')).toHaveCount(0);
 expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);expect(errors).toEqual([]);results.push({width,noOldFlood:true,approvalBanner:true,deduplicated:true,publishedShiftReminder:true,navigates:true,errors});await page.close();
}}finally{await browser.close();}await fs.writeFile(`${dir}/results.json`,JSON.stringify({scope:'Web foreground API fixture; not native/provider delivery',results},null,2));console.log(JSON.stringify(results));
