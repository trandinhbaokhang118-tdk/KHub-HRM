import {createRequire} from 'node:module';
import fs from 'node:fs/promises';
const require=createRequire(new URL('../frontend/package.json',import.meta.url));
const {chromium,expect}=require('@playwright/test');
const dir='docs/verification/function-search-2026-11-29';await fs.mkdir(dir,{recursive:true});
const browser=await chromium.launch({channel:'msedge',headless:true});const results=[];
try {for(const width of [1440,360]) {
 const page=await browser.newPage({viewport:{width,height:900},reducedMotion:'reduce'});const errors=[];page.on('pageerror',e=>errors.push(e.message));
 const rows=Array.from({length:25},(_,i)=>({id:'branch-'+i,name:i===0?'Chi nhánh Thủ Đức':'Chi nhánh '+i,address:'12 Đường kiểm thử',active:i!==24,wifi_configured:i===0,version:1,employee_count:i===0?7:0,owner_name:'Owner',demo:true}));
 await page.route('**/api/**',route=>{const p=new URL(route.request().url()).pathname.replace('/api/v1','');let body=[];if(p==='/auth/refresh')body={access_token:'fixture'};else if(p==='/me')body={id:'owner',name:'Chủ cơ sở',role:'owner',can_manage_branch:true,mfa_enabled:true,mfa_verified:true,branch:rows[0]};else if(p==='/branches')body=rows;else if(p==='/employees')body={items:[],total:0,page:1,page_size:30};return route.fulfill({json:body});});
 await page.goto('http://localhost:5173/catalog/branches');await expect(page.getByRole('heading',{name:'Danh sách chi nhánh',exact:true})).toBeVisible();
 await expect(page.locator('.branches-table-scroll tbody tr')).toHaveCount(20);
 expect(await page.locator('.topbar').evaluate(el=>Math.round(el.getBoundingClientRect().height))).toBe(width>700?62:56);
 await page.getByRole('button',{name:/Tìm kiếm chức năng/}).click();await page.getByLabel('Tìm chức năng',{exact:true}).fill('bao mat');await expect(page.locator('.header-search-results').getByRole('button',{name:'Bảo mật tài khoản',exact:true})).toBeVisible();await page.getByLabel('Tìm chức năng',{exact:true}).fill('luong');await page.getByLabel('Tìm chức năng',{exact:true}).press('ArrowDown');expect(await page.locator('.function-search-results > button.is-selected').getAttribute('data-index')).toBe('1');await page.screenshot({path:`${dir}/search-${width}.png`,fullPage:false});await page.getByLabel('Tìm chức năng',{exact:true}).fill('chi nhanh');await page.getByLabel('Tìm chức năng',{exact:true}).press('Enter');await expect(page).toHaveURL(/catalog\/branches$/);await expect(page.getByRole('dialog')).toHaveCount(0);await page.keyboard.press('Control+k');await expect(page.getByLabel('Tìm chức năng',{exact:true})).toBeVisible();await page.keyboard.press('Escape');
 if(width>700){await page.getByRole('button',{name:'Hướng dẫn thiết lập',exact:true}).click();await expect(page.getByRole('dialog')).toContainText('Tạo chi nhánh');await page.keyboard.press('Escape');await page.getByRole('button',{name:'Hỗ trợ',exact:true}).click();await expect(page.getByRole('dialog')).toContainText('Hỗ trợ KHub');await page.keyboard.press('Escape');}
 await page.screenshot({path:`${dir}/header-${width}.png`,fullPage:false});

 if(width>700){
  await expect(page.locator('.sidebar > .nav-label')).toHaveCount(0);expect(await page.getByRole('button',{name:'Nhân viên',exact:true}).evaluate(el=>getComputedStyle(el).fontSize)).toBe('15px');await page.getByRole('button',{name:'Danh mục',exact:true}).click();expect(await page.locator('.nav-group-children a').filter({hasText:'Chi nhánh'}).first().evaluate(el=>getComputedStyle(el).fontSize)).toBe('14px');
  await page.getByRole('button',{name:'Thu gọn sidebar',exact:true}).click();
  expect(await page.locator('.sidebar').evaluate(el=>Math.round(el.getBoundingClientRect().width))).toBe(80);
  await expect(page.locator('.sidebar > .brand .khub-mark')).toBeVisible();
  await page.getByRole('button',{name:'Nhân viên',exact:true}).hover();
  await expect(page.locator('.sidebar-flyout')).toBeVisible();
  await expect(page.locator('.sidebar-flyout').getByRole('link',{name:'Danh sách nhân viên',exact:true})).toBeVisible();
  const box=await page.locator('.sidebar-flyout').boundingBox();expect(box.x).toBeGreaterThanOrEqual(79);
  await page.screenshot({path:`${dir}/collapsed-flyout.png`,fullPage:true});
  await page.mouse.move(600,80);
  await page.getByRole('button',{name:'Mở rộng sidebar',exact:true}).click();expect(await page.locator('.sidebar').evaluate(el=>el.getBoundingClientRect().width)).toBeGreaterThan(200);
  await page.getByRole('button',{name:'Thu gọn sidebar',exact:true}).click();await page.getByRole('button',{name:'Nhân viên',exact:true}).hover();
  await page.locator('.sidebar-flyout').getByRole('link',{name:'Danh sách nhân viên',exact:true}).click();await expect(page).toHaveURL(/employees$/);
  await page.goto('http://localhost:5173/catalog/branches');await expect(page.locator('.branches-table-scroll tbody tr')).toHaveCount(20);
 }

 await page.getByRole('button',{name:'Trang sau',exact:true}).click();await expect(page.locator('.branches-table-scroll tbody tr')).toHaveCount(5);
 await page.getByLabel('Tên chi nhánh',{exact:true}).fill('thu duc');await page.getByRole('button',{name:'Lọc',exact:true}).click();await expect(page.locator('.branches-table-scroll tbody tr')).toHaveCount(1);
 await page.getByRole('button',{name:'Đồng bộ từ FABi',exact:true}).click();await expect(page.getByText('Chưa kết nối tài khoản FABi.',{exact:false})).toBeVisible();await page.getByRole('button',{name:'Đã hiểu',exact:true}).click();
 await page.screenshot({path:`${dir}/branches-${width}.png`,fullPage:true});
 await page.getByRole('link',{name:'Gia hạn',exact:true}).click();await expect(page.getByRole('heading',{name:'Gói dịch vụ KHub',exact:true})).toBeVisible();await expect(page.locator('.subscription-card')).toHaveCount(6);
 await expect(page.locator('.subscription-card').filter({hasText:'KH4'}).getByRole('button')).toBeDisabled();
 await page.locator('.subscription-card').filter({hasText:'KH10'}).getByRole('button').click();await page.getByLabel('Thời hạn gói',{exact:true}).selectOption('12');await expect(page.locator('.subscription-quote')).toContainText('1.800.000đ');
 const download=page.waitForEvent('download');await page.getByRole('button',{name:'Tải dự toán',exact:true}).click();expect((await download).suggestedFilename()).toBe('KHub-du-toan-kh10.txt');await page.getByRole('button',{name:'Đóng',exact:true}).click();
 await page.getByLabel('Chi nhánh gia hạn',{exact:true}).selectOption('branch-1');await expect(page).toHaveURL(/branch-1\/subscription$/);await expect(page.locator('.subscription-card').filter({hasText:'KH4'}).getByRole('button')).toBeEnabled();
 expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);expect(errors).toEqual([]);await page.screenshot({path:`${dir}/subscription-${width}.png`,fullPage:true});
 results.push({width,filter:true,pagination:true,renewalNavigation:true,sixPlans:true,capacityGuard:true,quoteDownload:true,branchSelection:true,errors});await page.close();
}}finally{await browser.close();}await fs.writeFile(`${dir}/catalog-results.json`,JSON.stringify({scope:'API fixture, actual Vite CSS; no billing or DB writes',results},null,2));console.log(JSON.stringify(results));
