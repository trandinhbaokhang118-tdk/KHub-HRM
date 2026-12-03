import { createRequire } from 'node:module';
import fs from 'node:fs/promises';
const require=createRequire(new URL('../frontend/package.json',import.meta.url));
const {chromium,expect}=require('@playwright/test');
const dir='docs/verification/attendance-approval-form-2026-12-02';await fs.mkdir(dir,{recursive:true});
const browser=await chromium.launch({channel:'msedge',headless:true});const results=[];
try { for(const width of [390,1440]) {
const page=await browser.newPage({viewport:{width,height:844}});const errors=[];const calls=[];page.on('pageerror',e=>errors.push(e.message));
await page.route('**/api/**',async route=>{const u=new URL(route.request().url());const path=u.pathname.replace('/api/v1','');calls.push(u.search);let body=[];
if(path==='/auth/refresh')body={access_token:'fixture'};
else if(path==='/me')body={id:'owner',name:'Owner Test',login:'owner@example.test',role:'owner',can_manage_branch:true,employee_id:null,mfa_enabled:true,mfa_verified:true,branch:{id:'b',name:'Test Branch',revision:1}};
else if(path==='/attendance-device/policy')body={version:0,config:null,allow_schedule_conversion:true};else if(path==='/approvals'){const cat=u.searchParams.get('category');const found=(!cat||cat==='all'||cat==='attendance')&&u.searchParams.get('q')!=='Nobody';body={items:found?[{id:'r1',kind:'attendance',category:'attendance',name:'Employee Test',label:'Bổ sung công',reason:'Quên chấm công',start_at:'2026-12-02T01:00:00Z',end_at:'2026-12-02T05:00:00Z',version:1}]:[],total:found?1:0,counts:{attendance:1},category_counts:{attendance:1}};}
await route.fulfill({json:body});});
await page.goto('http://localhost:5173/approvals?category=attendance');
if(width<701){await page.getByRole('button',{name:'Xem chi tiết',exact:true}).click();await page.locator('.oam-card').getByRole('button',{name:'Duyệt',exact:true}).click();}else{await page.locator('.approval-row-actions').getByRole('button',{name:'Duyệt',exact:true}).click();}
const dialog=page.getByRole('dialog');await expect(dialog).toBeVisible();await expect(dialog).toContainText('Duyệt bổ sung công');await expect(dialog.getByLabel('Chọn chi nhánh *',{exact:true})).toBeDisabled();await expect(dialog.getByLabel('Giờ bắt đầu *',{exact:true})).toHaveAttribute('readonly','');await expect(dialog.getByLabel('Ghi chú của nhân viên',{exact:true})).toHaveValue('Quên chấm công');await dialog.getByLabel('Ghi chú duyệt *',{exact:true}).fill('Đã đối chiếu công');await dialog.getByRole('checkbox',{name:'Quy đổi giờ qua duyệt ngoại lệ',exact:true}).check();await expect(dialog.getByLabel('Bắt đầu được chấp nhận *',{exact:true})).toBeVisible();await expect(dialog.getByLabel('Kết thúc được chấp nhận *',{exact:true})).toBeVisible();await page.screenshot({path:`${dir}/form-${width}.png`});await dialog.getByRole('button',{name:'Quay lại',exact:true}).click();await expect(dialog).toHaveCount(0);expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);expect(errors).toEqual([]);results.push({width,errors,passed:true});await page.close();
}}finally{await browser.close();await fs.writeFile(`${dir}/results.json`,JSON.stringify(results,null,2));}
