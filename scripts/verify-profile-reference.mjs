import {createRequire} from 'node:module';
import fs from 'node:fs/promises';
import assert from 'node:assert/strict';
const require=createRequire(new URL('../frontend/package.json',import.meta.url));
const {build}=require('esbuild');
const {chromium,expect}=require('@playwright/test');
const out='docs/verification/profile-reference-2026-12-04';
await fs.mkdir(out,{recursive:true});
const bundle=await build({stdin:{contents:`import React from 'react';import{createRoot}from'react-dom/client';import{MemoryRouter}from'react-router-dom';import{QueryClient,QueryClientProvider}from'@tanstack/react-query';import{WorkspaceContext}from'./workspace';import{PersonalProfilePage}from'./pages/PersonalProfile';import './fonts.css';import './styles.css';import './brand.css';const me={id:'owner-1',role:'owner',name:'Chủ cơ sở fixture',login:'owner@example.test',branch:{id:'branch-1',name:'KHub fixture'}};const employee=new URLSearchParams(location.search).has('employee');createRoot(document.getElementById('root')).render(<MemoryRouter><QueryClientProvider client={new QueryClient({defaultOptions:{queries:{retry:false}}})}><WorkspaceContext.Provider value={{me,refresh:async()=>{}}}><main className="main-content"><PersonalProfilePage employeeId={employee?'employee-1':undefined} onBack={employee?()=>{}:undefined}/></main></WorkspaceContext.Provider></QueryClientProvider></MemoryRouter>);`,resolveDir:new URL('../frontend/src',import.meta.url).pathname.replace(/^\/(.:)/,'$1'),loader:'tsx'},plugins:[{name:'public-fonts',setup(b){b.onResolve({filter:/^\/fonts\//},args=>({path:new URL('../frontend/public'+args.path,import.meta.url).pathname.replace(/^\/(.:)/,'$1')}));}}],outfile:'profile.js',conditions:['style'],bundle:true,write:false,format:'iife',jsx:'automatic',loader:{'.woff2':'dataurl','.woff':'dataurl'}});
const browser=await chromium.launch({channel:'msedge',headless:true});const results=[];
const image=Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+j9xkAAAAASUVORK5CYII=','base64');
try { for(const width of [1590,390]) for(const employee of [false,true]) {
 const page=await browser.newPage({viewport:{width,height:1000}});const errors=[];page.on('pageerror',e=>errors.push(e.message));
 let version=employee?1:0, document=null, conflict=false;
 let personal={last_name:'Nguyễn',first_name:employee?'Nhân viên fixture':'Chủ cơ sở fixture',email:employee?'employee@example.test':'owner@example.test',phone:'0900000000',birth_date:'2000-01-01',gender:'Chưa cung cấp',province:'Tỉnh fixture',ward:'Phường fixture',address:'Địa chỉ fixture',current_province:'Tỉnh fixture',current_ward:'Phường fixture',current_address:'Địa chỉ fixture',join_date:'2026-01-01',work_form:'FULLTIME',official_salary:0};
 const detail=()=>({id:'employee-1',name:'Nguyễn Nhân viên fixture',code:'NV-FIXTURE',position:'Phục vụ',active:true,version,employment_status:'permanent',department_id:'dept-1',position_id:'position-1',weekly_minutes:2400,target_minutes:1920,skills:[],personal,identity_front_saved:!!document,identity_back_saved:document?.identity_type==='cccd'});
 await page.route('http://khub.test/**',async route=>{
  const req=route.request(),url=new URL(req.url()),path=url.pathname.replace('/api/v1','');
  if(path.includes('/identity') && !path.includes('sections')) {
   if(req.method()==='GET')return route.fulfill({json:{version,identity_type:document?.identity_type||'cccd',identity_number:document?.identity_number||'',identity_date:document?.identity_date||'',front:document?.front?{mime:'image/png',base64:document.front}:null,back:document?.back?{mime:'image/png',base64:document.back}:null}});
   const body=req.postDataJSON();assert.equal(body.version,version);
   if(conflict)return route.fulfill({status:409,json:{message:'Phiên bản hồ sơ đã thay đổi. Tải lại để cập nhật.'}});
   document={...document,...body};personal={...personal,identity_type:body.identity_type,identity_number:body.identity_number,identity_date:body.identity_date};version++;return route.fulfill({json:{version}});
  }
  if(path==='/account/profile')return route.fulfill({json:{personal,version,identity_front_saved:!!document,identity_back_saved:!!document?.back}});
  if(path==='/account/profile-history')return route.fulfill({json:{items:[],total:0}});
  if(path==='/employee-records/employee-1')return route.fulfill({json:detail()});
  if(path==='/employees/employee-1/profile-history')return route.fulfill({json:[]});
  if(path==='/departments')return route.fulfill({json:[{id:'dept-1',name:'Bộ phận fixture',active:true}]});
  if(path==='/catalog')return route.fulfill({json:{items:url.searchParams.get('kind')==='position'?[{id:'position-1',name:'Phục vụ',active:true}]:[],total:url.searchParams.get('kind')==='position'?1:0}});
  if(path.includes('/sections/basic')||path==='/account/profile/basic') {const body=req.postDataJSON();assert.equal(body.version,version);personal={...personal,...body.values};version++;return route.fulfill({json:{version}});}
  if(path.startsWith('/employees/')&&req.method()==='DELETE') {assert.equal(Number(url.searchParams.get('version')),version);version++;return route.fulfill({json:{archived:true}});}
  return route.fulfill({contentType:'text/html',body:'<!doctype html><html><body style="margin:0"><div id="root"></div></body></html>'});
 });
 await page.goto(`http://khub.test/${employee?'?employee=1':''}`);for(const file of bundle.outputFiles){if(file.path.endsWith('.css'))await page.addStyleTag({content:file.text});else await page.addScriptTag({content:file.text});}
 const name=employee?'Nguyễn Nhân viên fixture':'Nguyễn Chủ cơ sở fixture';await expect(page.getByRole('heading',{name,exact:true})).toBeVisible();
 assert.equal(await page.locator('.personal-profile').evaluate(el=>getComputedStyle(el).fontFamily),'Arial, sans-serif');
 await page.screenshot({path:`${out}/${employee?'employee':'own'}-${width}.png`,fullPage:true});
 await page.getByRole('button',{name:'Bổ sung giấy tờ',exact:true}).click();const dialog=page.getByRole('dialog',{name:'Giấy tờ tùy thân',exact:true});await expect(dialog).toBeVisible();
 await expect(dialog).toHaveCSS('max-width','1000px');
 await page.screenshot({path:`${out}/identity-${employee?'employee':'own'}-${width}.png`,fullPage:true});
 await page.getByLabel('Số CCCD',{exact:true}).fill('000000000001');
 const date=page.getByLabel('Ngày cấp CCCD',{exact:true});await date.fill('30/02/2020');assert.equal(await date.evaluate(el=>el.checkValidity()),false);
 await date.fill('01/01/2020');assert.equal(await date.evaluate(el=>el.checkValidity()),true);
 await dialog.getByRole('button',{name:'Mở lịch chọn ngày',exact:true}).click();await page.getByLabel('Năm',{exact:true}).selectOption('2000');await page.getByLabel('Tháng',{exact:true}).selectOption('1');await page.getByRole('button',{name:'29/02/2000',exact:true}).click();await expect(date).toHaveValue('29/02/2000');
 await dialog.getByRole('button',{name:'Mở lịch chọn ngày',exact:true}).click();await page.keyboard.press('Escape');await expect(dialog).toBeVisible();await expect(page.getByLabel('Lịch chọn ngày',{exact:true})).toHaveCount(0);
 await page.getByLabel('Mặt trước căn cước công dân',{exact:true}).setInputFiles({name:'front.png',mimeType:'image/png',buffer:image});await page.getByLabel('Mặt sau căn cước công dân',{exact:true}).setInputFiles({name:'back.png',mimeType:'image/png',buffer:image});
 await dialog.getByRole('button',{name:'Lưu',exact:true}).click();await expect(dialog).toHaveCount(0);assert.equal(document.identity_date,'2000-02-29');await expect(page.getByText('Đã lưu ảnh giấy tờ riêng tư',{exact:true})).toBeVisible();
 await page.getByRole('button',{name:'Cập nhật giấy tờ',exact:true}).click();await expect(page.getByLabel('Số CCCD',{exact:true})).toHaveValue('000000000001');await expect(dialog.locator('.identity-upload img')).toHaveCount(2);
 await page.getByRole('button',{name:'Hộ chiếu',exact:true}).click();await expect(dialog.locator('.identity-upload')).toHaveCount(1);await page.getByLabel('Số hộ chiếu',{exact:true}).fill('P00000001');await page.getByLabel('Trang thông tin hộ chiếu',{exact:true}).setInputFiles({name:'passport.png',mimeType:'image/png',buffer:image});conflict=true;
 await dialog.getByRole('button',{name:'Lưu',exact:true}).click();await expect(page.getByText('Phiên bản hồ sơ đã thay đổi. Tải lại để cập nhật.',{exact:true})).toBeVisible();await expect(page.getByLabel('Số hộ chiếu',{exact:true})).toHaveValue('P00000001');conflict=false;await dialog.getByRole('button',{name:'Lưu',exact:true}).click();await expect(dialog).toHaveCount(0);
 const basic=page.locator('.personal-card').filter({has:page.getByRole('heading',{name:'Thông tin cơ bản',exact:true})});await basic.getByRole('button',{name:'Cập nhật',exact:true}).click();await page.getByLabel('Số điện thoại *',{exact:true}).fill('0900000001');await page.getByRole('button',{name:'Lưu',exact:true}).click();await expect(page.getByRole('dialog')).toHaveCount(0);await expect(page.getByText('0900000001',{exact:true})).toBeVisible();
 if(employee){await page.getByRole('button',{name:'Thay đổi chức vụ',exact:true}).click();await expect(page.getByRole('dialog')).toBeVisible();await expect(page.locator('[name=position_id]')).toBeFocused();await page.getByRole('button',{name:'Quay lại',exact:true}).click();await page.getByRole('button',{name:'Thay đổi lương, loại nhân viên',exact:true}).click();await expect(page.locator('[name=official_salary]')).toBeFocused();await page.getByRole('button',{name:'Quay lại',exact:true}).click();}
 await page.getByRole('button',{name:'Công việc',exact:true}).click();await page.getByRole('button',{name:'Lịch sử hoạt động',exact:true}).click();await page.getByRole('button',{name:'Cá nhân',exact:true}).click();assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth),false);assert.deepEqual(errors,[]);
 results.push({width,employee,layout:true,identitySaveReopen:true,passport:true,conflictPreserves:true,dateTyping:true,leapDay:true,escapeCalendar:true,basicSave:true,buttons:true,noOverflow:true,errors});await page.close();
}}finally{await browser.close();}
await fs.writeFile(`${out}/results.json`,JSON.stringify(results,null,2));console.log(JSON.stringify(results));
