import { createRequire } from 'node:module';import fs from 'node:fs/promises';
const require=createRequire(new URL('../frontend/package.json',import.meta.url));const {chromium,expect}=require('@playwright/test');
const dir='docs/verification/account-subpages-2026-12-02';await fs.mkdir(dir,{recursive:true});const browser=await chromium.launch({channel:'msedge',headless:true});const results=[];
try{for(const kind of ['owner','manager','employee'])for(const width of [360,390]){const page=await browser.newPage({viewport:{width,height:844}});const errors=[];page.on('pageerror',e=>errors.push(e.message));const calls=[];
await page.route('**/api/**',async route=>{const path=new URL(route.request().url()).pathname.replace('/api/v1','');calls.push(path);let body=[];
if(path==='/auth/refresh')body={access_token:'fixture'};
else if(path==='/me')body={id:kind,name:'Test Account',login:'account@example.test',role:kind==='owner'?'owner':'employee',can_manage_branch:kind!=='employee',employee_id:kind==='owner'?null:'emp',mfa_enabled:true,mfa_verified:true,branch:{id:'b',name:'Test Branch',revision:1}};
else if(path==='/approvals')body={items:[],total:0,counts:{},category_counts:{}};
else if(path==='/account/profile')body={personal:{},version:0};
else if(path==='/account/profile-history')body={items:[],total:0};
else if(path==='/mobile/own-profile')body={name:'Test Account',code:'TEST',position:'Test',personal:{}};
await route.fulfill({json:body});});
await page.goto('http://localhost:5173/employee/account');
for(const name of ['Cài đặt thông báo','Giao diện','Ngôn ngữ','Đóng góp ý kiến, báo lỗi','Cộng đồng KHub trên Facebook']){await page.locator('.mobile-account').getByRole('button',{name:new RegExp(name)}).click();await expect(page.getByRole('dialog')).toBeVisible();await page.keyboard.press('Escape');await expect(page.getByRole('dialog')).toHaveCount(0);}
await page.locator('.mobile-account').getByRole('link',{name:'Bảo mật',exact:true}).click();
for(const route of ['account/security','notifications','internal/bulletins']){await page.goto(`http://localhost:5173/${route}`);if(route==='account/security'){await expect(page.locator('.account-security')).toBeVisible();await page.locator('.account-security').getByRole('button',{name:'Đổi mật khẩu',exact:true}).click();await expect(page.locator('.security-password')).toBeVisible();}const header=page.locator('.mobile-account-route-header');await expect(header).toBeVisible();await expect(page.locator('.topbar:visible')).toHaveCount(0);await expect(page.locator('.employee-app-header:visible')).toHaveCount(0);await expect(header.getByRole('link',{name:'Quay lại Tài khoản'})).toHaveAttribute('href','/employee/account');expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);await page.screenshot({path:`${dir}/${kind}-${route.replaceAll('/','-')}-${width}.png`});await header.getByRole('link',{name:'Quay lại Tài khoản'}).click();await expect(page.locator('.mobile-account')).toBeVisible();}
expect(errors).toEqual([]);results.push({kind,width,subpages:true,panels:true,errors});await page.close();}
}finally{await browser.close();}await fs.writeFile(`${dir}/results.json`,JSON.stringify(results,null,2));console.log(JSON.stringify(results));
