import {createRequire} from 'node:module';
const require=createRequire(new URL('../frontend/package.json',import.meta.url));
const {chromium,expect}=require('@playwright/test');
const browser=await chromium.launch({channel:'msedge',headless:true});
try { for (const width of [1440,360]) {
const page=await browser.newPage({viewport:{width,height:900}});
await page.route('**/api/**',route=>{const p=new URL(route.request().url()).pathname.replace('/api/v1','');let body=[];if(p==='/auth/refresh')body={access_token:'fixture'};else if(p==='/me')body={id:'setup-owner',name:'Owner',role:'owner',can_manage_branch:true,mfa_enabled:true,mfa_verified:true,branch:{id:'setup-branch',name:'Branch',revision:1}};else if(p==='/branches')body=[];return route.fulfill({json:body});});
await page.goto('http://localhost:5173/catalog/branches');
await page.evaluate(()=>localStorage.removeItem('khub-setup-v1:setup-owner:setup-branch')); await page.reload(); await page.getByRole('button',{name:'Hướng dẫn thiết lập',exact:true}).click();
for (const title of ['Thêm nhân viên','Xếp lịch làm việc','Quản lý chấm công','Xem hướng dẫn chấm công']) {
await page.getByRole('button',{name:new RegExp(title)}).click();
await page.getByRole('button',{name:'Đã xem hướng dẫn',exact:true}).click();
}
await expect(page.getByRole('button',{name:'Bảng giá',exact:true})).toBeVisible();
await page.reload();await expect(page.getByRole('button',{name:'Bảng giá',exact:true})).toBeVisible();
await page.getByRole('button',{name:'Bảng giá',exact:true}).click();await expect(page).toHaveURL(/branches\/setup-branch\/subscription$/);
console.log(JSON.stringify({width,completed:true,persisted:true,pricingNavigation:true}));await page.close();
}} finally {await browser.close();}

