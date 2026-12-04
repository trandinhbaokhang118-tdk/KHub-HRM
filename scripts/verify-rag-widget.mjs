import { createRequire } from 'node:module';import fs from 'node:fs/promises';
const require=createRequire(new URL('../frontend/package.json',import.meta.url));const {chromium,expect}=require('@playwright/test');
const dir='docs/verification/owner-message-header-2026-12-02';await fs.mkdir(dir,{recursive:true});const browser=await chromium.launch({channel:'msedge',headless:true});const results=[];
try{for(const kind of ['owner','employee'])for(const width of [360,390]){const page=await browser.newPage({viewport:{width,height:844}});const errors=[];const calls=[];page.on('pageerror',e=>errors.push(e.message));
await page.route('**/api/**',async route=>{const path=new URL(route.request().url()).pathname.replace('/api/v1','');calls.push(path);let body=[];
if(path==='/auth/refresh')body={access_token:'fixture'};
else if(path==='/me')body={id:kind,name:'Test Account',login:'account@example.test',role:kind==='owner'?'owner':'employee',can_manage_branch:kind!=='employee',employee_id:kind==='owner'?null:'emp',mfa_enabled:true,mfa_verified:true,branch:{id:'b',name:'Test Branch',revision:1}};
else if(path==='/approvals')body={items:[],total:0,counts:{},category_counts:{}};
else if(path==='/project-knowledge/stream'){const question=route.request().postDataJSON().question;if(question==='hi')return route.fulfill({contentType:'application/x-ndjson',body:[{stage:'checking',elapsed_ms:0},{stage:'complete',elapsed_ms:1,result:{mode:'conversation',answer:'Chào bạn từ backend.',sources:[]}}].map(x=>JSON.stringify(x)).join('\n')+'\n'});const result={mode:'online',retrieval:'keyword',answer:'Đăng ký ca chưa phải được phân công.',sources:[{id:'s',source:'project.md',section:'Đăng ký ca',text:'Đăng ký thể hiện mong muốn.'}]};return route.fulfill({contentType:'application/x-ndjson',body:[{stage:'retrieving',elapsed_ms:0},{stage:'drafting',elapsed_ms:1},{stage:'complete',elapsed_ms:2,result}].map(x=>JSON.stringify(x)).join('\n')+'\n'});}
else if(path==='/account/profile')body={personal:{},version:0};
else if(path==='/account/profile-history')body={items:[],total:0};
else if(path==='/mobile/own-profile')body={name:'Test Account',code:'TEST',position:'Test',personal:{}};
await route.fulfill({json:body});});
await page.goto('http://localhost:5173/employee/messages',{waitUntil:'domcontentloaded'});
await page.getByRole('button',{name:'Hỏi AI KHub',exact:true}).click();
await expect(page.getByRole('dialog',{name:'Hỏi AI KHub',exact:true})).toBeVisible();
await expect(page.getByRole('log')).toBeVisible();
await expect(page.getByText('Câu hỏi của bạn',{exact:true})).toHaveCount(0);
await page.getByRole('textbox',{name:'Nhập tin nhắn cho trợ lý KHub'}).fill('hi');await page.getByRole('button',{name:'Gửi tin nhắn',exact:true}).click();await expect(page.locator('.knowledge-bubble.is-user')).toHaveText('hi');await expect(page.getByText('Chào bạn từ backend.')).toBeVisible();await expect(page.getByRole('textbox',{name:'Nhập tin nhắn cho trợ lý KHub'})).toHaveValue('');
await page.getByRole('textbox',{name:'Nhập tin nhắn cho trợ lý KHub'}).fill('Đăng ký ca là gì?');
await page.getByRole('textbox',{name:'Nhập tin nhắn cho trợ lý KHub'}).press('Enter');
await expect(page.getByText('Đăng ký ca chưa phải được phân công.',{exact:true})).toBeVisible();
await expect(page.locator('.knowledge-bubble.is-user')).toHaveCount(2);await expect(page.getByRole('textbox',{name:'Nhập tin nhắn cho trợ lý KHub'})).toHaveValue('');
await page.locator('.knowledge-sources > summary').click();await expect(page.locator('.source-book > strong')).toHaveText('Hướng dẫn sử dụng KHub');await page.locator('.source-chapter > summary').click();await expect(page.locator('.source-chapter p')).toBeVisible();await page.screenshot({path:'.run/rag-'+kind+'-'+width+'.png'});await page.getByRole('button',{name:'Đóng trợ lý'}).click();await expect(page.getByRole('button',{name:'Hỏi AI KHub',exact:true})).toBeFocused();
expect(errors).toEqual([]);results.push({kind,width,floating:true,opens:true,closes:true,errors});await page.close();}
}finally{await browser.close();await fs.writeFile('.run/rag-widget-results.json',JSON.stringify(results,null,2));}console.log(results);
