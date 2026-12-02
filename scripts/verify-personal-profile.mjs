import { createRequire } from 'node:module';
import fs from 'node:fs/promises';
const require=createRequire(new URL('../frontend/package.json',import.meta.url));
const {chromium,expect}=require('@playwright/test');
const dir='docs/verification/personal-profile-2026-12-02';await fs.mkdir(dir,{recursive:true});
const browser=await chromium.launch({channel:'msedge',headless:true});const results=[];
try{for(const width of [1440,390]){
 const page=await browser.newPage({viewport:{width,height:950}});const errors=[];page.on('pageerror',e=>errors.push(e.message));let personal={},version=0,events=[],fail=false;
 await page.route('**/api/**',async route=>{const req=route.request();const path=new URL(req.url()).pathname.replace('/api/v1','');let body=[],status=200;
 if(path==='/auth/refresh')body={access_token:'fixture'};
 else if(path==='/me')body={id:'owner',name:'Test Owner',login:'owner@example.test',role:'owner',can_manage_branch:true,mfa_enabled:true,mfa_verified:true,employee_id:null,branch:{id:'branch',name:'Test Branch',revision:1}};
 else if(path==='/account/profile')body={personal,version};
 else if(path==='/account/profile-history')body={items:events,total:events.length};
 else if(path.startsWith('/account/profile/')&&req.method()==='PUT'){if(fail){status=409;body={detail:'Dữ liệu đã thay đổi. Tải lại hồ sơ.'};}else{const data=req.postDataJSON();expect(data.version).toBe(version);personal={...personal,...data.values};version++;events.unshift({id:String(version),section:path.split('/').at(-1),created_at:'2026-12-02T03:00:00Z'});body={personal,version};}}
 else if(path==='/approvals')body={items:[],total:0,counts:{},category_counts:{}};
 else if(req.method()!=='GET')throw new Error('Unexpected mutation '+path);
 await route.fulfill({status,json:body});});
 await page.goto('http://localhost:5173/account/profile');
 const card=page.locator('.personal-card').filter({has:page.getByRole('heading',{name:'Thông tin cơ bản',exact:true})});
 await card.getByRole('button',{name:'Cập nhật',exact:true}).click();const modal=page.getByRole('dialog');await expect(modal).toBeVisible();
 await modal.getByLabel('Họ *',{exact:true}).fill('Test');await modal.getByLabel('Tên *',{exact:true}).fill('Owner');
 await modal.getByLabel('Số điện thoại *',{exact:true}).fill('0900000000');await modal.getByLabel('Ngày sinh *',{exact:true}).fill('1990-01-01');await modal.getByLabel('Giới tính *',{exact:true}).selectOption('Nam');
 for(const label of ['Tỉnh/thành thường trú','Phường/xã thường trú','Địa chỉ thường trú','Tỉnh/thành nơi ở hiện tại','Phường/xã nơi ở hiện tại','Địa chỉ nơi ở hiện tại'])await modal.getByLabel(label+' *',{exact:true}).fill('Test');
 await page.screenshot({path:`${dir}/editor-${width}.png`});await modal.getByRole('button',{name:'Lưu',exact:true}).click();await expect(modal).toHaveCount(0);await expect(card).toContainText('0900000000');
 await page.getByRole('button',{name:'Lịch sử hoạt động',exact:true}).click();await page.screenshot({path:`${dir}/history-${width}.png`,fullPage:true});await page.getByText('Nhật ký cập nhật hồ sơ',{exact:true}).first().click();await expect(page.locator('.personal-activity-cards .personal-card')).toHaveCount(4);await expect(page.locator('.personal-history')).toContainText('Cập nhật thông tin cơ bản');await expect(page.locator('.personal-update')).toHaveCount(0);
 await page.getByRole('navigation',{name:'Thông tin cá nhân'}).getByRole('button',{name:'Công việc',exact:true}).click();await expect(page.locator('.personal-update')).toHaveCount(6);
 for(const title of ['Thông tin công việc','Chấm công','Giấy tờ đính kèm','Hợp đồng','Cấu hình lương','Thuế, bảo hiểm']){const section=page.locator('.personal-card').filter({has:page.getByRole('heading',{name:title,exact:true})});await section.getByRole('button',{name:'Cập nhật',exact:true}).click();await expect(page.getByRole('dialog')).toBeVisible();await page.getByRole('dialog').getByRole('button',{name:'Quay lại',exact:true}).click();}
 await page.getByRole('button',{name:'Cá nhân',exact:true}).click();await card.getByRole('button',{name:'Cập nhật',exact:true}).click();fail=true;await page.getByRole('dialog').getByRole('button',{name:'Lưu',exact:true}).click();await expect(page.getByRole('dialog').getByRole('alert')).toBeVisible();await page.getByRole('dialog').getByRole('button',{name:'Quay lại',exact:true}).click();
 expect(await page.evaluate(()=>document.documentElement.scrollWidth<=window.innerWidth)).toBeTruthy();expect(errors).toEqual([]);await page.screenshot({path:`${dir}/profile-${width}.png`});results.push({width,save:true,history:true,sectionDialogs:6,errorPreservesDialog:true,errors});await page.close();
}}finally{await browser.close();}await fs.writeFile(`${dir}/results.json`,JSON.stringify({scope:'API fixtures only; backend independently tested on PostgreSQL',results},null,2));console.log(JSON.stringify(results));
