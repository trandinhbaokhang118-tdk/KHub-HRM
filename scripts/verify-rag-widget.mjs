import { createRequire } from 'node:module';import fs from 'node:fs/promises';
const require=createRequire(new URL('../frontend/package.json',import.meta.url));const {chromium,expect}=require('@playwright/test');
const dir='docs/verification/owner-message-header-2026-12-02';await fs.mkdir(dir,{recursive:true});const browser=await chromium.launch({channel:'msedge',headless:true});const results=[];
try{for(const kind of ['owner','employee'])for(const width of [360,390]){const page=await browser.newPage({viewport:{width,height:844}});const errors=[];const calls=[];page.on('pageerror',e=>errors.push(e.message));
await page.route('**/api/**',async route=>{const path=new URL(route.request().url()).pathname.replace('/api/v1','');calls.push(path);let body=[];
if(path==='/auth/refresh')body={access_token:'fixture'};
else if(path==='/me')body={id:kind,name:'Test Account',login:'account@example.test',role:kind==='owner'?'owner':'employee',can_manage_branch:kind!=='employee',employee_id:kind==='owner'?null:'emp',mfa_enabled:true,mfa_verified:true,branch:{id:'b',name:'Test Branch',revision:1}};
else if(path==='/approvals')body={items:[],total:0,counts:{},category_counts:{}};
else if(path==='/account/profile')body={personal:{},version:0};
else if(path==='/account/profile-history')body={items:[],total:0};
else if(path==='/mobile/own-profile')body={name:'Test Account',code:'TEST',position:'Test',personal:{}};
await route.fulfill({json:body});});
await page.goto('http://localhost:5173/employee/messages',{waitUntil:'domcontentloaded'});
await page.getByRole('button',{name:'Hỏi AI KHub',exact:true}).click();
await expect(page.getByRole('dialog',{name:'Hỏi AI KHub',exact:true})).toBeVisible();
await expect(page.getByRole('heading',{name:'Bạn cần hướng dẫn gì?'})).toBeVisible();
await page.getByRole('button',{name:'Đóng trợ lý'}).click();await expect(page.getByRole('button',{name:'Hỏi AI KHub',exact:true})).toBeFocused();
expect(errors).toEqual([]);results.push({kind,width,floating:true,opens:true,closes:true,errors});await page.close();}
}finally{await browser.close();await fs.writeFile('.run/rag-widget-results.json',JSON.stringify(results,null,2));}console.log(results);
