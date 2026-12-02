import {createRequire} from 'node:module';import fs from 'node:fs/promises';
const require=createRequire(new URL('../frontend/package.json',import.meta.url));const {chromium,expect}=require('@playwright/test');
const dir='docs/verification/owner-bottom-nav-2026-12-02';await fs.mkdir(dir,{recursive:true});const browser=await chromium.launch({channel:'msedge',headless:true});const results=[];
try {for(const width of [360,390]) {const page=await browser.newPage({viewport:{width,height:844}});let configured=true,writes=0;const errors=[];page.on('pageerror',e=>errors.push(e.message));
await page.route('**/api/**',async route=>{const req=route.request(),path=new URL(req.url()).pathname.replace('/api/v1','');let body=[];if(path==='/auth/refresh')body={access_token:'fixture'};else if(path==='/me')body={id:'owner',name:'Chá»§ cÆ¡ sá»Ÿ',role:'owner',can_manage_branch:true,mfa_enabled:true,mfa_verified:true,branch:{id:'branch',name:'Khub',revision:1}};else if(path==='/branches')body=[{id:'branch',name:'Khub',active:true,wifi_configured:configured}];else if(path==='/branches/branch/attendance-setup'){body={branch_id:'branch',version:1,wifi_ssid:'',wifi_bssid:'',automatic_checkin_enabled:false};if(req.method()==='PUT'){writes++;configured=true;body={...body,...req.postDataJSON(),version:2}}}else if(path==='/staff-tasks')body={items:[],total:0};else if(path.startsWith('/attendance/work'))body={days:[]};else if(path==='/approvals')body={items:[],total:0,counts:{},category_counts:{}};await route.fulfill({json:body})});
await page.goto('http://localhost:5173/account/profile');
const nav=page.getByRole('navigation',{name:'Điều hướng chủ cơ sở',exact:true});
for (const label of ['Trang chủ','Tác vụ','Tin nhắn','Tài khoản']) {
await nav.getByRole('link',{name:label,exact:true}).click();await expect(nav).toBeVisible();await expect(nav.getByRole('link',{name:label,exact:true})).toHaveAttribute('aria-current','page');
await page.waitForTimeout(550);await page.evaluate(()=>window.scrollTo(0,document.body.scrollHeight));
const metrics=await nav.evaluate(el=>{const r=el.getBoundingClientRect();return {bottom:r.bottom,height:r.height,viewport:innerHeight,hit:el.contains(document.elementFromPoint(r.width/2,r.top+20)),parent:el.parentElement.className}});
expect(Math.abs(metrics.bottom-metrics.viewport)).toBeLessThan(2);expect(metrics.hit).toBe(true);expect(metrics.parent).toContain('owner-shell');results.push({width,label,...metrics});
}await page.screenshot({path:`${dir}/account-${width}.png`});expect(errors).toEqual([]);await page.reload();await expect(nav).toBeVisible();expect(await page.locator('.omh-nav').count()).toBe(0);await page.close();}
}finally{await browser.close();await fs.writeFile(`${dir}/results.json`,JSON.stringify(results,null,2))}
