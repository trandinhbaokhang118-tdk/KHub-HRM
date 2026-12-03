import {createRequire} from 'node:module';
import fs from 'node:fs/promises';
import assert from 'node:assert/strict';
const require=createRequire(new URL('../frontend/package.json',import.meta.url));
const {build}=require('esbuild');
const {chromium,expect}=require('@playwright/test');
const out='docs/verification/positions-2026-12-04';
await fs.mkdir(out,{recursive:true});
const bundle=await build({stdin:{contents:`import React from 'react';import{createRoot}from'react-dom/client';import{MemoryRouter}from'react-router-dom';import{QueryClient,QueryClientProvider}from'@tanstack/react-query';import{WorkspaceContext}from'./workspace';import{PositionsPage}from'./pages/Positions';import './fonts.css';import './styles.css';const me={role:'owner',name:'Owner',branch:{id:'branch',name:'Branch'}};createRoot(document.getElementById('root')).render(<MemoryRouter><QueryClientProvider client={new QueryClient({defaultOptions:{queries:{retry:false}}})}><WorkspaceContext.Provider value={{me,refresh:async()=>{}}}><PositionsPage/></WorkspaceContext.Provider></QueryClientProvider></MemoryRouter>);`,resolveDir:new URL('../frontend/src',import.meta.url).pathname.replace(/^\/(.:)/,'$1'),loader:'tsx'},plugins:[{name:'public-fonts',setup(b){b.onResolve({filter:/^\/fonts\//},args=>({path:new URL('../frontend/public'+args.path,import.meta.url).pathname.replace(/^\/(.:)/,'$1')}));}}],outfile:'positions.js',conditions:['style'],bundle:true,write:false,format:'iife',jsx:'automatic',loader:{'.woff2':'dataurl','.woff':'dataurl'}});
const browser=await chromium.launch({channel:'msedge',headless:true});const results=[];
try { for(const width of [1920,390]) {
 const page=await browser.newPage({viewport:{width,height:920}});const errors=[];page.on('pageerror',e=>errors.push(e.message));
 const items=Array.from({length:25},(_,i)=>({id:`position-${i+1}`,name:`Chức vụ ${String(i+1).padStart(2,'0')}`,description:'Mô tả chức vụ',active:i!==24,version:1,employee_count:i===0?1:0,access_role:null}));
 const catalog=[{code:'tasks.read',label:'Xem công việc',group:'Công việc',dependencies:[]},{code:'tasks.write',label:'Giao công việc',group:'Công việc',dependencies:['tasks.read']}];
 let mutations=0;
 await page.route('http://khub.test/**',async route=>{
  const request=route.request(),url=new URL(request.url());const path=url.pathname.replace('/api/v1','');
  if(path==='/access/permissions')return route.fulfill({json:catalog});
  if(path==='/catalog' && request.method()==='GET'){
   const q=url.searchParams.get('q')||'',active=url.searchParams.get('active');
   const filtered=items.filter(x=>x.name.includes(q)&&(active===null || x.active===(active==='true')));
   const size=Number(url.searchParams.get('page_size')),p=Number(url.searchParams.get('page'));
   return route.fulfill({json:{items:filtered.slice((p-1)*size,p*size),total:filtered.length}});
  }
  if(path.startsWith('/catalog') && request.method()!=='GET'){
   const data=request.postDataJSON();mutations++;
   const existing=items.find(x=>path.endsWith('/'+x.id));
   if(request.method()==='DELETE'){
    if(existing.employee_count)return route.fulfill({status:409,json:{message:'Chức vụ đang được gán cho nhân viên.'}});
    items.splice(items.indexOf(existing),1);return route.fulfill({json:{deleted:true}});
   }
   if(existing && data.name==='Xung đột')return route.fulfill({status:409,json:{message:'Phiên bản đã thay đổi. Tải lại trước khi sửa.'}});
   const role=data.permissions.length?{id:'role-'+mutations,name:data.name,description:data.description,permissions:data.permissions,active:data.active,version:1}:null;
   const row={...data,id:existing?.id||'new-'+mutations,version:(existing?.version||0)+1,employee_count:0,web_access:data.permissions.length>0,access_role:role};
   if(existing)Object.assign(existing,row);else items.unshift(row);
   return route.fulfill({status:existing?200:201,json:row});
  }
  return route.fulfill({contentType:'text/html',body:'<html><body style="margin:0;padding:16px;box-sizing:border-box"><div id="root"></div></body></html>'});
 });
 await page.goto('http://khub.test');for(const file of bundle.outputFiles){if(file.path.endsWith('.css'))await page.addStyleTag({content:file.text});else await page.addScriptTag({content:file.text});}
 await expect(page.getByRole('cell',{name:'Chức vụ 01',exact:true})).toBeVisible();assert.equal(await page.locator('tbody tr').count(),20);
 await page.getByRole('button',{name:'Trang sau',exact:true}).click();await expect(page.getByRole('cell',{name:'Chức vụ 21',exact:true})).toBeVisible();assert.equal(await page.locator('tbody tr').count(),5);
 await page.getByRole('button',{name:'Trang đầu',exact:true}).click();
 await page.getByLabel('Trạng thái chức vụ').selectOption('inactive');await page.getByRole('button',{name:'Lọc',exact:true}).click();await expect(page.getByRole('cell',{name:'Chức vụ 25',exact:true})).toBeVisible();assert.equal(await page.locator('tbody tr').count(),1);
 await page.getByRole('button',{name:'Đặt lại bộ lọc'}).click();await expect(page.getByRole('cell',{name:'Chức vụ 01',exact:true})).toBeVisible();
 await page.screenshot({path:`${out}/list-${width}.png`,fullPage:true});
 await page.getByRole('button',{name:'Thêm mới',exact:true}).click();
 await page.getByLabel('Tên chức vụ *',{exact:true}).fill('Trưởng ca mới');await page.getByLabel('Mô tả',{exact:true}).fill('Giám sát công việc');
 await page.getByLabel('CMS KHub',{exact:true}).check();await page.getByLabel('Giao công việc',{exact:true}).check();await expect(page.getByLabel('Xem công việc',{exact:true})).toBeChecked();
 await page.screenshot({path:`${out}/create-${width}.png`,fullPage:true});
 await page.getByRole('button',{name:'Lưu',exact:true}).click();await expect(page.getByRole('dialog')).toHaveCount(0);await expect(page.getByRole('cell',{name:'Trưởng ca mới',exact:true})).toBeVisible();
 await page.getByRole('button',{name:'Sửa Trưởng ca mới',exact:true}).click();await expect(page.getByLabel('Giao công việc',{exact:true})).toBeChecked();
 await page.getByLabel('Tên chức vụ *',{exact:true}).fill('Xung đột');await page.getByLabel('Lý do cập nhật *',{exact:true}).fill('Kiểm tra lỗi phiên bản');await page.getByRole('button',{name:'Lưu',exact:true}).click();await expect(page.getByText('Phiên bản đã thay đổi. Tải lại trước khi sửa.',{exact:true})).toBeVisible();await expect(page.getByLabel('Tên chức vụ *',{exact:true})).toHaveValue('Xung đột');
 await page.getByRole('button',{name:'Quay lại',exact:true}).click();
 await page.getByRole('button',{name:'Sao chép Trưởng ca mới',exact:true}).click();await expect(page.getByLabel('Tên chức vụ *',{exact:true})).toHaveValue('Trưởng ca mới (bản sao)');await page.getByRole('button',{name:'Lưu',exact:true}).click();await expect(page.getByRole('dialog')).toHaveCount(0);
 await page.getByRole('button',{name:'Xóa Trưởng ca mới (bản sao)',exact:true}).click();await page.getByLabel('Lý do xóa').fill('Xóa bản sao kiểm thử');await page.getByRole('button',{name:'Xóa chức vụ',exact:true}).click();await expect(page.getByRole('dialog')).toHaveCount(0);
 await page.getByRole('button',{name:'Xóa Chức vụ 01',exact:true}).click();await page.getByLabel('Lý do xóa').fill('Xác minh chặn tham chiếu');await page.getByRole('button',{name:'Xóa chức vụ',exact:true}).click();await expect(page.getByText('Chức vụ đang được gán cho nhân viên.',{exact:true})).toBeVisible();await page.keyboard.press('Escape');
 assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth),false);assert.deepEqual(errors,[]);
 results.push({width,pagination:true,filters:true,create:true,permissionsDependencies:true,persistence:true,conflictPreservesForm:true,copy:true,delete:true,usedGuard:true,noOverflow:true,errors});await page.close();
}}finally{await browser.close();}
await fs.writeFile(`${out}/results.json`,JSON.stringify(results,null,2));console.log(JSON.stringify(results));
