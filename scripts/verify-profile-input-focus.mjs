import { createRequire } from 'node:module';import fs from 'node:fs/promises';
const require=createRequire(new URL('../frontend/package.json',import.meta.url));const {chromium,expect}=require('@playwright/test');
const dir='docs/verification/profile-input-focus-2026-12-02';await fs.mkdir(dir,{recursive:true});const browser=await chromium.launch({channel:'msedge',headless:true});const results=[];
try{for(const kind of ['owner','manager','employee'])for(const width of [360,390]){const page=await browser.newPage({viewport:{width,height:844}});const errors=[];page.on('pageerror',e=>errors.push(e.message));const calls=[];
await page.route('**/api/**',async route=>{const path=new URL(route.request().url()).pathname.replace('/api/v1','');calls.push(path);let body=[];
if(path==='/auth/refresh')body={access_token:'fixture'};
else if(path==='/me')body={id:kind,name:'Test Account',login:'account@example.test',role:kind==='owner'?'owner':'employee',can_manage_branch:kind!=='employee',employee_id:kind==='owner'?null:'emp',mfa_enabled:true,mfa_verified:true,branch:{id:'b',name:'Test Branch',revision:1}};
else if(path==='/approvals')body={items:[],total:0,counts:{},category_counts:{}};
else if(path==='/account/profile')body={personal:{},version:0};
else if(path==='/account/profile-history')body={items:[],total:0};
else if(path==='/mobile/own-profile')body={name:'Test Account',code:'TEST',position:'Test',personal:{}};
await route.fulfill({json:body});});
await page.goto('http://localhost:5173/employee/account');await page.locator('.ma-profile-open').click();await page.getByRole('button',{name:'Sửa thông tin cơ bản',exact:true}).click();await expect(page.locator('.ma-basic-editor')).toBeVisible();
const inputs=page.locator('.ma-basic-editor .form-fields label input');const checked=[];
for(let i=0;i<await inputs.count();i++){const input=inputs.nth(i);await input.focus();const style=await input.evaluate(el=>({inner:getComputedStyle(el).boxShadow,outline:getComputedStyle(el).outlineStyle,border:getComputedStyle(el).borderTopWidth,outer:getComputedStyle(el.closest('label')).boxShadow}));expect(style.inner).toBe('none');expect(style.outline).toBe('none');expect(style.border).toBe('0px');expect(style.outer).not.toBe('none');checked.push(await input.getAttribute('name'));}
const bank=page.locator('input[name=bank_account]');await bank.fill('123456789');await page.screenshot({path:`${dir}/${kind}-${width}.png`,fullPage:true});expect(await bank.inputValue()).toBe('123456789');expect(errors).toEqual([]);results.push({kind,width,checked,errors});await page.close();}
}finally{await browser.close();}await fs.writeFile(`${dir}/results.json`,JSON.stringify(results,null,2));console.log(JSON.stringify(results));
