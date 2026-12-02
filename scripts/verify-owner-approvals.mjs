import { createRequire } from 'node:module';
import fs from 'node:fs/promises';
const require=createRequire(new URL('../frontend/package.json',import.meta.url));
const {chromium,expect}=require('@playwright/test');
const dir='docs/verification/owner-approvals-2026-12-02';await fs.mkdir(dir,{recursive:true});
const browser=await chromium.launch({channel:'msedge',headless:true});const results=[];
try { for(const width of [360,390,1440]) {
const page=await browser.newPage({viewport:{width,height:844}});const errors=[];const calls=[];page.on('pageerror',e=>errors.push(e.message));
await page.route('**/api/**',async route=>{const u=new URL(route.request().url());const path=u.pathname.replace('/api/v1','');calls.push(u.search);let body=[];
if(path==='/auth/refresh')body={access_token:'fixture'};
else if(path==='/me')body={id:'owner',name:'Owner Test',login:'owner@example.test',role:'owner',can_manage_branch:true,employee_id:null,mfa_enabled:true,mfa_verified:true,branch:{id:'b',name:'Test Branch',revision:1}};
else if(path==='/approvals'){const cat=u.searchParams.get('category');const found=(!cat||cat==='all'||cat==='attendance')&&u.searchParams.get('q')!=='Nobody';body={items:found?[{id:'r1',kind:'attendance',category:'attendance',name:'Employee Test',label:'Bổ sung công',reason:'Quên chấm công',start_at:'2026-12-02T01:00:00Z',end_at:'2026-12-02T05:00:00Z',version:1}]:[],total:found?1:0,counts:{attendance:1},category_counts:{attendance:1}};}
await route.fulfill({json:body});});
await page.goto('http://localhost:5173/approvals');
if(width<701){await expect(page.getByRole('heading',{name:'Trung tâm yêu cầu'})).toBeVisible();await expect(page.locator('.oam-group')).toHaveCount(1);await page.screenshot({path:`${dir}/overview-${width}.png`});
await page.getByRole('button',{name:'Xem chi tiết',exact:true}).click();await expect(page.locator('.oam-card')).toHaveCount(1);await expect(page.locator('.oam-card')).toContainText('Employee Test');await page.screenshot({path:`${dir}/detail-${width}.png`});
await page.getByRole('button',{name:'Xem tổng quát',exact:true}).click();await page.locator('.oam-group').click();await expect(page).toHaveURL(/category=attendance/);await expect(page.locator('.oam-card')).toHaveCount(1);
for(const action of ['Duyệt','Từ chối']){await page.locator('.oam-card').getByRole('button',{name:action,exact:true}).click();const dialog=page.getByRole('dialog');await expect(dialog).toBeVisible();await expect(dialog).toContainText('Employee Test');await expect(dialog.getByRole('textbox',{name:'Lý do quyết định'})).toBeVisible();await page.keyboard.press('Escape');await expect(dialog).toHaveCount(0);}
await page.getByRole('button',{name:'Mở bộ lọc'}).click();await expect(page.getByRole('dialog',{name:'Bộ lọc',exact:true})).toBeVisible();const box=await page.getByRole('dialog').boundingBox();expect(box.x).toBeGreaterThanOrEqual(0);expect(box.x+box.width).toBeLessThanOrEqual(width+1);expect(box.y+box.height).toBeLessThanOrEqual(845);await page.screenshot({path:`${dir}/filter-${width}.png`});await page.getByRole('dialog').getByLabel('Tìm nhân viên').fill('Nobody');await page.getByRole('button',{name:'Áp dụng',exact:true}).click();await expect(page.locator('.oam-empty')).toBeVisible();expect(calls.some(c=>c.includes('q=Nobody'))).toBe(true);
await page.getByRole('button',{name:'Mở bộ lọc'}).click();await page.getByRole('button',{name:'Đặt lại',exact:true}).click();await page.keyboard.press('Escape');await expect(page.locator('.oam-empty')).toBeVisible();
expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);
}else{await expect(page.locator('.approval-categories')).toBeVisible();await expect(page.locator('.owner-approvals-mobile')).toHaveCount(0);}
expect(errors).toEqual([]);results.push({width,errors,passed:true});await page.close();
}} finally {await browser.close();await fs.writeFile(`${dir}/results.json`,JSON.stringify(results,null,2));}
