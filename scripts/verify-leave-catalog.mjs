import {createRequire} from 'node:module';
import fs from 'node:fs/promises';
import assert from 'node:assert/strict';
const require=createRequire(new URL('../frontend/package.json',import.meta.url));
const {build}=require('esbuild');
const {chromium}=require('@playwright/test');
const out='docs/verification/leave-catalog-2026-11-29';
await fs.mkdir(out,{recursive:true});
const bundle=await build({stdin:{contents:`import React from 'react';import{createRoot}from'react-dom/client';import{MemoryRouter}from'react-router-dom';import{QueryClient,QueryClientProvider}from'@tanstack/react-query';import{WorkspaceContext}from'./workspace';import{CatalogPage}from'./pages/Catalog';import './fonts.css';import './styles.css';import './brand.css';const me={role:'owner',name:'Owner',branch:{id:'branch',name:'Branch'}};createRoot(document.getElementById('root')).render(<MemoryRouter><QueryClientProvider client={new QueryClient({defaultOptions:{queries:{retry:false}}})}><WorkspaceContext.Provider value={{me,refresh:async()=>{}}}><CatalogPage kind="leave"/></WorkspaceContext.Provider></QueryClientProvider></MemoryRouter>);`,resolveDir:new URL('../frontend/src',import.meta.url).pathname.replace(/^\/(.:)/,'$1'),loader:'tsx'},plugins:[{name:'public-fonts',setup(b){b.onResolve({filter:/^\/fonts\//},args=>({path:new URL('../frontend/public'+args.path,import.meta.url).pathname.replace(/^\/(.:)/,'$1')}));}}],outfile:'catalog.js',conditions:['style'],bundle:true,write:false,format:'iife',jsx:'automatic',loader:{'.woff2':'dataurl','.woff':'dataurl'}});
const browser=await chromium.launch({channel:'msedge',headless:true});const results=[];
try { for(const width of [1440,360]) {
const page=await browser.newPage({viewport:{width,height:900}});await page.clock.install();const errors=[];page.on('pageerror',e=>errors.push(e.message));
const items=Array.from({length:45},(_,i)=>({id:`leave-${i+1}`,name:`Loại nghỉ ${String(i+1).padStart(2,'0')}`,active:i!==44,version:1,paid:i%2===0,annual_minutes:4800}));
await page.route('http://khub.test/**',async route=>{const url=new URL(route.request().url());if(url.pathname==='/api/v1/leave-types')return route.fulfill({json:items});if(url.pathname==='/api/v1/employees')return route.fulfill({json:{items:[{id:'emp',name:'Employee',code:'NV01'}],total:1}});if(url.pathname==='/api/v1/leave-balances')return route.fulfill({json:[{...items[0],used_minutes:480,year:2026}]});return route.fulfill({contentType:'text/html',body:'<html><head></head><body style="margin:0;padding:16px;box-sizing:border-box"><div id="root"></div></body></html>'});});
await page.goto('http://khub.test');for(const file of bundle.outputFiles){if(file.path.endsWith('.css'))await page.addStyleTag({content:file.text});else if(file.path.endsWith('.js'))await page.addScriptTag({content:file.text});}
await page.getByRole('cell',{name:'Loại nghỉ 01',exact:true}).waitFor();assert.equal(await page.locator('tbody tr').count(),20);
await page.getByRole('button',{name:'Trang sau',exact:true}).click();await page.getByRole('cell',{name:'Loại nghỉ 21',exact:true}).waitFor();
await page.getByRole('button',{name:'Trang cuối',exact:true}).click();await page.getByRole('cell',{name:'Loại nghỉ 41',exact:true}).waitFor();assert.equal(await page.locator('tbody tr').count(),4);
await page.getByLabel('Số dòng mỗi trang',{exact:true}).selectOption('50');await page.getByRole('cell',{name:'Loại nghỉ 01',exact:true}).waitFor();assert.equal(await page.locator('tbody tr').count(),44);
await page.getByLabel('Loại ngày nghỉ',{exact:true}).selectOption('leave-45');await page.getByLabel('Trạng thái',{exact:true}).selectOption('inactive');await page.getByRole('button',{name:'Lọc',exact:true}).click();await page.getByRole('cell',{name:'Loại nghỉ 45',exact:true}).waitFor();assert.equal(await page.locator('tbody tr').count(),1);
await page.getByRole('button',{name:'Đặt lại bộ lọc',exact:true}).click();await page.getByRole('cell',{name:'Loại nghỉ 01',exact:true}).waitFor();
await page.getByRole('button',{name:'Quy tắc chuyển đổi ngày nghỉ',exact:true}).click();await page.getByRole('dialog').waitFor();await page.keyboard.press('Escape');
await page.getByRole('button',{name:'Xem ngày nghỉ còn lại',exact:true}).click();await page.getByLabel('Nhân viên',{exact:true}).selectOption('emp');await page.locator('.leave-balance-table').waitFor();await page.keyboard.press('Escape');
await page.getByRole('button',{name:'Thêm mới',exact:true}).click();await page.getByRole('dialog',{name:'Thêm loại ngày nghỉ'}).waitFor();await page.keyboard.press('Escape');
await page.getByRole('button',{name:'Sửa / ngừng dùng',exact:true}).first().click();await page.getByRole('dialog',{name:'Sửa loại ngày nghỉ'}).waitFor();await page.keyboard.press('Escape');
assert.equal(await page.getByRole('link',{name:'Xem đơn nghỉ của nhân viên'}).getAttribute('href'),'/leave');
items[0].name='Nghỉ đồng bộ';await page.clock.fastForward(31000);await page.getByRole('cell',{name:'Nghỉ đồng bộ',exact:true}).waitFor();
await page.getByLabel('Tìm loại ngày nghỉ',{exact:true}).fill('không tìm thấy');await page.getByText('Chưa có danh mục phù hợp',{exact:true}).waitFor();await page.getByRole('button',{name:'Đặt lại bộ lọc',exact:true}).click();await page.getByLabel('Số dòng mỗi trang',{exact:true}).selectOption('20');await page.getByRole('cell',{name:'Nghỉ đồng bộ',exact:true}).waitFor();await page.locator('.catalog-table-scroll').evaluate(el=>el.scrollLeft=0);await page.getByRole('heading',{name:'Danh sách loại ngày nghỉ',exact:true}).first().click();
const overflow=await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth);assert.equal(overflow,false);assert.deepEqual(errors,[]);
await page.screenshot({path:`${out}/${width}.png`,fullPage:true});results.push({width,status:'passed',pagination:true,filters:true,dialogs:true,polling:true,emptySearch:true,rootOverflow:overflow,errors});await page.close();
}} finally {await browser.close();}
await fs.writeFile(`${out}/results.json`,JSON.stringify(results,null,2));console.log(JSON.stringify(results));

