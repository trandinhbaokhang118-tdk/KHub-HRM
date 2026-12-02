import {createRequire} from 'node:module';import fs from 'node:fs/promises';
const require=createRequire(new URL('../frontend/package.json',import.meta.url));const {chromium,expect}=require('@playwright/test');
const dir='docs/verification/owner-tasks-2026-12-02';await fs.mkdir(dir,{recursive:true});const browser=await chromium.launch({channel:'msedge',headless:true});const results=[];
try {for(const width of [360,390,430,1440]) {const page=await browser.newPage({viewport:{width,height:width===1440?1000:844}});let configured=true,writes=0;const errors=[];page.on('pageerror',e=>errors.push(e.message));
await page.route('**/api/**',async route=>{const req=route.request(),path=new URL(req.url()).pathname.replace('/api/v1','');let body=[];if(path==='/auth/refresh')body={access_token:'fixture'};else if(path==='/me')body={id:'owner',name:'Chá»§ cÆ¡ sá»Ÿ',role:'owner',can_manage_branch:true,mfa_enabled:true,mfa_verified:true,branch:{id:'branch',name:'Khub',revision:1}};else if(path==='/branches')body=[{id:'branch',name:'Khub',active:true,wifi_configured:configured}];else if(path==='/branches/branch/attendance-setup'){body={branch_id:'branch',version:1,wifi_ssid:'',wifi_bssid:'',automatic_checkin_enabled:false};if(req.method()==='PUT'){writes++;configured=true;body={...body,...req.postDataJSON(),version:2}}}else if(path==='/staff-tasks')body={items:[],total:0};else if(path.startsWith('/attendance/work'))body={days:[]};else if(path==='/approvals')body={items:[],total:0,counts:{},category_counts:{}};await route.fulfill({json:body})});
await page.goto('http://localhost:5173/tasks');
if(width<700){
const hub=page.locator('.owner-tasks');await expect(hub).toBeVisible();await expect(hub.locator('.ot-group')).toHaveCount(13);
const titles=await hub.locator('.ot-group h2').allTextContents();expect(titles).toEqual(['Nhân viên','Tuyển dụng','Hợp đồng','Lịch làm việc','Chấm công','Công việc','Truyền thông nội bộ','Lương','Báo cáo','Cấu hình tính lương','Danh mục','Cài đặt','Khác']);
await page.screenshot({path:`${dir}/top-${width}.png`});
for(const title of ['Lương','Báo cáo','Cấu hình tính lương','Danh mục','Cài đặt','Khác']){await hub.getByRole('heading',{name:title,exact:true}).scrollIntoViewIfNeeded();await page.screenshot({path:`${dir}/${titles.indexOf(title)}-${width}.png`});}
expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);
await page.getByRole('button',{name:'Tìm tác vụ',exact:true}).click();await page.getByRole('searchbox').fill('wifi');await expect(hub.locator('.ot-item')).toHaveCount(1);await expect(hub.locator('.ot-item')).toHaveAttribute('href','/settings/wifi');
await page.getByRole('searchbox').fill('zzzz');await expect(hub.getByRole('status')).toHaveText('Không tìm thấy tác vụ phù hợp.');await page.getByRole('button',{name:'Đóng tìm tác vụ'}).click();
await page.getByRole('button',{name:'Hiển thị dạng danh sách'}).click();await expect(hub).toHaveClass(/ot-list/);await page.getByRole('button',{name:'Hiển thị dạng lưới'}).click();
await page.getByRole('button',{name:'Hướng dẫn tác vụ'}).click();await expect(page.getByRole('dialog')).toBeVisible();await page.keyboard.press('Escape');
await hub.getByRole('link',{name:'Danh sách công việc',exact:true}).click();await expect(page.locator('.task-directory:visible')).toHaveCount(1);await expect(hub).toHaveCount(0);await page.getByRole('navigation',{name:'Điều hướng chủ cơ sở',exact:true}).getByRole('link',{name:'Tác vụ',exact:true}).click();await expect(hub).toBeVisible();
await page.reload();await expect(hub).toBeVisible();
results.push({width,titles,items:await hub.locator('.ot-item').count(),overflow:false,search:true,list:true,help:true,workLink:true,reload:true,errors});
}else{await expect(page.locator('.owner-tasks')).toBeHidden();await expect(page.locator('.task-directory:visible')).toHaveCount(1);results.push({width,desktopPreserved:true,errors});}
expect(errors).toEqual([]);await page.close();}
}finally{await browser.close();await fs.writeFile(`${dir}/results.json`,JSON.stringify(results,null,2))}
