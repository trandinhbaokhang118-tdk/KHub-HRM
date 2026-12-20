// Browser regressions against actual React components with intercepted API fixtures.
// These checks never contact the operational database and do not certify backend E2E.
import { createRequire } from 'node:module';
import fs from 'node:fs/promises';
import path from 'node:path';
import assert from 'node:assert/strict';
const root = path.resolve(import.meta.dirname, '..');
const require = createRequire(path.join(root, 'frontend/package.json'));
const { build } = require('esbuild');
const { chromium, expect } = require('@playwright/test');
const output = path.join(root, '.run/object-actions-ui');
const evidence = path.join(root, 'docs/verification/object-actions-2026-11-15');
const production = process.argv.includes('--production');
const employeesOnly = process.argv.includes('--employees-only');
const profilesOnly = process.argv.includes('--profiles-only');
await fs.mkdir(evidence, { recursive: true });
const source = `
import React, {useState} from 'react';
import {createRoot} from 'react-dom/client';
import {QueryClient,QueryClientProvider} from '@tanstack/react-query';
import {BrowserRouter} from 'react-router-dom';
import {Form,Field} from './frontend/src/components';
import {WorkspaceContext} from './frontend/src/workspace';
import {EmployeesPage} from './frontend/src/pages/Employees';
import {ProfilesPage} from './frontend/src/pages/Profiles';
import {AuthPage} from './frontend/src/pages/Auth';
import {AvailabilityPage} from './frontend/src/pages/Employee';
import App from './frontend/src/App';
import './frontend/src/fonts.css';
import './frontend/src/styles.css';
import './frontend/src/brand.css';
const client=new QueryClient({defaultOptions:{queries:{retry:false,refetchOnWindowFocus:false}}});
const me={id:'owner',name:'Chủ kiểm thử',role:'owner',can_manage_branch:true,employee_id:null,branch:{id:'branch',name:'Chi nhánh kiểm thử',revision:1,demo:true}};
window.qa={calls:0,disabled:false};
function FormHarness(){
 const [disabled,setDisabled]=useState(false);
 window.qa.setDisabled=setDisabled;
 return <Form disabled={disabled} label="Lưu kiểm thử" onSubmit={async data=>{
 window.qa.calls++; window.qa.value=data.get('name');
 await new Promise((resolve,reject)=>{window.qa.resolve=resolve;window.qa.reject=()=>reject(new Error('Lỗi kiểm thử có chủ đích'));});
 }}><Field label="Tên kiểm thử"><input name="name" defaultValue="Giữ nội dung" required /></Field></Form>;
}
const mode=new URLSearchParams(location.search).get('mode');
function AvailabilityHarness(){
 const [id,setId]=useState('week-one');window.qa.switchPeriod=()=>setId('week-two');
 const period={id,start_at:'2026-11-16T00:00:00Z',end_at:'2026-11-23T00:00:00Z',deadline:'2026-11-20T00:00:00Z',registration_open:true};
 return <WorkspaceContext.Provider value={{me:{...me,role:'employee',employee_id:'employee'},period,refresh:async()=>{await client.invalidateQueries()}}}><AvailabilityPage/></WorkspaceContext.Provider>;
}
const content=mode==='form'?<FormHarness/>:mode==='availability'?<AvailabilityHarness/>:mode==='employees'?<EmployeesPage/>:mode==='profiles'?<ProfilesPage/>:<AuthPage mode={mode==='register'?'register':'login'} onLogin={()=>{window.qa.loggedIn=true}}/>;
createRoot(document.getElementById('root')).render(<React.StrictMode><QueryClientProvider client={client}>{mode==='app'?<App/>:<WorkspaceContext.Provider value={{me,period:undefined,refresh:async()=>{await client.invalidateQueries()}}}><BrowserRouter>{content}</BrowserRouter></WorkspaceContext.Provider>}</QueryClientProvider></React.StrictMode>);
`;
if (!production) await build({ absWorkingDir: root, stdin: { contents: source, resolveDir: root, sourcefile: 'qa.tsx', loader: 'tsx' }, outdir: output,
  nodePaths:[path.join(root,'frontend/node_modules')],
  bundle: true, format: 'iife', jsx: 'automatic', external: ['/fonts/*', '/images/*'],
  loader: { '.woff2': 'file', '.woff': 'file', '.svg': 'file', '.png': 'file' },
  plugins: [{ name: 'test-css-without-tailwind-build', setup(build) { build.onLoad({filter:/styles\.css$/},async({path:filename})=>({contents:(await fs.readFile(filename,'utf8')).replace(/@import "tailwindcss" source\("\.\/"\);/,'').replace(/@theme/,':root'),loader:'css',resolveDir:path.dirname(filename)})); } }],
});
const [js,css]=production?['','']:await Promise.all(['stdin.js','stdin.css'].map(name=>fs.readFile(path.join(output,name),'utf8')));
const productionHtml=production?await fs.readFile(path.join(root,'frontend/dist/index.html'),'utf8'):'';
const browser=await chromium.launch({executablePath:process.env.QA_CHROME_PATH||'C:/Program Files/Google/Chrome/Application/chrome.exe',headless:true});
const report=[];
const employee={id:'employee',code:'NV-QA',name:'Nhân viên kiểm thử',position:'Phục vụ',active:true,weekly_minutes:2400,target_minutes:1440,version:1,has_account:false,account_id:null,department_id:'archived',employment_status:'permanent',skills:[{skill_id:'skill',level:3}]};
try {
 for(const width of [1440,360]){
  const context=await browser.newContext({viewport:{width,height:900},reducedMotion:'reduce',serviceWorkers:'block'});
  const page=await context.newPage(); const errors=[]; page.on('pageerror',e=>errors.push(e.message));
  const go = mode => page.goto('http://khub.test/' + (production ? ({employees:'employees',profiles:'profiles',availability:'availability',login:'login',register:'register'}[mode] || 'app') : '?mode='+mode));
  let skillsState='held',releaseSkills, writes=[],failPatch=false,patchState='normal',releasePatch,departmentsState='held',releaseDepartments;
  let employeeSession=false;
  let releaseInvitation,invitationWrites=0;
  let releaseArchive,archiveWrites=0;
  let appSession=true,notificationRead=false,notificationWrites=0,notificationState='fail',releaseNotification,logoutState='fail',logoutWrites=0,releaseLogout;
  let intervals=[{id:'interval',employee_id:'employee',start_at:'2026-11-16T00:00:00Z',end_at:'2026-11-16T04:00:00Z'}],registered=false,availabilityState='held',releaseAvailability,availabilityWrites=0;
  await page.route('http://khub.test/**',async route=>{
   const req=route.request(),url=new URL(req.url()),p=url.pathname;
   if(p.startsWith('/api/v1/')){
    let status=200,body=[];
    if(p==='/api/v1/skills'){
     if(skillsState==='held')await new Promise(resolve=>releaseSkills=resolve);
     if(skillsState==='fail'){status=503;body={message:'Không tải được kỹ năng kiểm thử.'};}
     else body=[{id:'skill',name:'Phục vụ'}];
    }else if(p==='/api/v1/me')body={id:employeeSession?'employee-user':'owner',name:'Chủ kiểm thử',role:employeeSession?'employee':'owner',can_manage_branch:!employeeSession,employee_id:employeeSession?'employee':null,mfa_enabled:false,mfa_verified:false,branch:{id:'branch',name:'Chi nhánh kiểm thử',revision:1,demo:true,rest_minutes:480,daily_minutes:480}};
    else if(p==='/api/v1/branches')body=[{id:'branch',name:'Chi nhánh kiểm thử',active:true,version:1,demo:true}];
    else if(p==='/api/v1/periods')body=[{id:'week-one',start_at:'2026-11-16T00:00:00Z',end_at:'2026-11-23T00:00:00Z',deadline:'2026-11-20T00:00:00Z',registration_open:true},{id:'week-two',start_at:'2026-11-23T00:00:00Z',end_at:'2026-11-30T00:00:00Z',deadline:'2026-11-27T00:00:00Z',registration_open:true}];
    else if(p==='/api/v1/reports')body={items:[],total_minutes:0,total_assignments:0,published_revision:null};
    else if(p==='/api/v1/periods/week-one/availability')body=intervals;
    else if(p==='/api/v1/periods/week-two/availability')body=[{id:'other-interval',employee_id:'employee',start_at:'2026-11-23T03:00:00Z',end_at:'2026-11-23T06:00:00Z'}];
    else if(p==='/api/v1/periods/week-one/availability/me'&&req.method()==='PUT'){
      availabilityWrites++;const input=req.postDataJSON();
      if(availabilityState==='held')await new Promise(resolve=>releaseAvailability=resolve);
      intervals=input.intervals.map((item,index)=>({id:'saved-'+index,employee_id:'employee',...item}));body={};
    }
    else if(p==='/api/v1/periods/week-one/shifts')body=[{id:'shift',period_id:'week-one',label:'Ca kiểm thử',start_at:'2026-11-16T00:00:00Z',end_at:'2026-11-16T04:00:00Z',version:1,requirements:[{id:'req-one',label:'Vị trí tuần một',headcount:1,skills:{}}]}];
    else if(p==='/api/v1/periods/week-two/shifts')body=[{id:'shift-two',period_id:'week-two',label:'Ca tuần hai',start_at:'2026-11-23T03:00:00Z',end_at:'2026-11-23T06:00:00Z',version:1,requirements:[{id:'req-two',label:'Vị trí tuần hai',headcount:1,skills:{}}]}];
    else if(p.endsWith('/schedules'))body=[{id:p.includes('week-one')?'schedule-one':'schedule-two',period_id:p.includes('week-one')?'week-one':'week-two',revision:1,version:1,input_revision:1,state:'draft',assignments:[]}];
    else if(p==='/api/v1/recommendations')body={mode:'fallback',message:'Gợi ý tuần một theo quy tắc',candidates:[]};
    else if(p.endsWith('/registrations/me')){
      if(req.method()==='POST')registered=true;
      if(req.method()==='DELETE')registered=false;
      body=registered?['shift']:[];
    }
    else if(p==='/api/v1/notifications')body=[{id:'notice',message:'Thông báo kiểm thử',read:notificationRead,created_at:'2026-11-15T00:00:00Z'}];
    else if(p==='/api/v1/notifications/notice'&&req.method()==='PATCH'){
      notificationWrites++;
      if(notificationState==='held')await new Promise(resolve=>releaseNotification=resolve);
      if(notificationState==='fail'){status=503;body={message:'Không thể đọc thông báo kiểm thử.'};}else{notificationRead=true;body={};}
    }
    else if(p==='/api/v1/auth/logout'){
      logoutWrites++;
      if(logoutState==='held')await new Promise(resolve=>releaseLogout=resolve);
      if(logoutState==='fail'){status=503;body={message:'Không thể đăng xuất kiểm thử.'};}else{appSession=false;body={};}
    }
    else if(p==='/api/v1/employees')body={items:[employee,{...employee,id:'employee-two',code:'NV-QB',name:'Nhân viên khác'}],total:2};
    else if(p==='/api/v1/employees/employee/account-invitation'){
      invitationWrites++;await new Promise(resolve=>releaseInvitation=resolve);
      body={invitation:'employee-one-invitation-fixture-only',expires_at:'2026-11-22T00:00:00Z'};
    }
    else if(p==='/api/v1/employees/employee-two/account-invitation'){
      invitationWrites++;body={invitation:'employee-two-invitation-fixture-only',expires_at:'2026-11-22T00:00:00Z'};
    }
    else if(p==='/api/v1/employees/employee'&&req.method()==='DELETE'){
      archiveWrites++;await new Promise(resolve=>releaseArchive=resolve);body={};
    }
    else if(p==='/api/v1/employees/employee'&&req.method()==='PATCH'){
     writes.push(req.postDataJSON());
     if(patchState==='held')await new Promise(resolve=>releasePatch=resolve);
     status=failPatch?409:200;body=failPatch?{message:'Hồ sơ đã thay đổi. Hãy tải lại.'}:{...employee,...req.postDataJSON()};
    }else if(p==='/api/v1/departments'){
      if(departmentsState==='held')await new Promise(resolve=>releaseDepartments=resolve);
      if(departmentsState==='fail'){status=503;body={message:'Không tải được bộ phận kiểm thử.'};}
      else body=[{id:'archived',name:'Bộ phận cũ',active:false,version:1}];
    }
    else if(p==='/api/v1/profile-requests')body={items:[],total:0};
    else if(p.endsWith('/employment')&&req.method()==='PUT'){writes.push(req.postDataJSON());body=employee;}
    else if(p==='/api/v1/auth/login'){status=401;body={message:'Tài khoản hoặc mật khẩu không đúng.'};}
    else if(p==='/api/v1/auth/refresh'){status=appSession?200:401;body=appSession?{access_token:'fixture-only'}:{message:'Guest'};}
    return route.fulfill({status,contentType:'application/json',body:JSON.stringify(body)});
   }
   if(p==='/qa.js')return route.fulfill({contentType:'text/javascript',body:js});
   if(p==='/qa.css')return route.fulfill({contentType:'text/css',body:css});
   if(production && p.startsWith('/assets/'))return route.fulfill({body:await fs.readFile(path.join(root,'frontend/dist',p)),contentType:p.endsWith('.css')?'text/css':'text/javascript'});
   if(/\.(png|svg|woff2|woff)$/.test(p)){
    try{return route.fulfill({body:await fs.readFile(path.join(root,'frontend/public',p)),contentType:p.endsWith('.svg')?'image/svg+xml':p.endsWith('.png')?'image/png':'font/woff2'});}catch{return route.fulfill({status:404,body:''});}
   }
   return route.fulfill({contentType:'text/html',body:productionHtml||'<!doctype html><html><head><meta charset="UTF-8"><meta name="viewport" content="width=device-width,initial-scale=1"><link rel="stylesheet" href="/qa.css"></head><body><div id="root"></div><script src="/qa.js"></script></body></html>'});
  });
  if(!production){
  await page.goto('http://khub.test/?mode=form');
  await page.getByRole('button',{name:'Lưu kiểm thử',exact:true}).waitFor();
  await page.locator('form').evaluate(form=>{form.dispatchEvent(new Event('submit',{bubbles:true,cancelable:true}));form.dispatchEvent(new Event('submit',{bubbles:true,cancelable:true}));});
  assert.equal(await page.evaluate(()=>window.qa.calls),1);
  await page.evaluate(()=>window.qa.reject());
  await page.getByRole('alert').getByText('Lỗi kiểm thử có chủ đích',{exact:true}).waitFor();
  assert.equal(await page.getByLabel('Tên kiểm thử',{exact:true}).inputValue(),'Giữ nội dung');
  await page.evaluate(()=>window.qa.setDisabled(true));
  await expect(page.getByRole('button',{name:'Lưu kiểm thử',exact:true})).toBeDisabled();
  await page.locator('form').evaluate(form=>form.dispatchEvent(new Event('submit',{bubbles:true,cancelable:true})));
  assert.equal(await page.evaluate(()=>window.qa.calls),1);
  await page.evaluate(()=>window.qa.setDisabled(false));
  await page.getByRole('button',{name:'Lưu kiểm thử',exact:true}).click();
  assert.equal(await page.evaluate(()=>window.qa.calls),2); await page.evaluate(()=>window.qa.resolve());
  await expect(page.getByRole('button',{name:'Lưu kiểm thử',exact:true})).toBeEnabled();
  }

  await go('employees');
  await page.getByRole('button',{name:'Sửa Nhân viên kiểm thử',exact:true}).click();
  await expect(page.getByRole('button',{name:'Lưu thay đổi',exact:true})).toBeDisabled();
  await page.getByText('Đang tải kỹ năng…',{exact:true}).waitFor();
  await page.getByLabel('Họ và tên',{exact:true}).fill('Đổi tên an toàn');
  await page.getByRole('dialog').locator('form').evaluate(form=>form.dispatchEvent(new Event('submit',{bubbles:true,cancelable:true})));
  assert.equal(writes.length,0);
  skillsState='fail';releaseSkills();
  await page.getByRole('dialog').getByRole('alert').getByText('Không tải được kỹ năng kiểm thử.',{exact:true}).waitFor();
  await expect(page.getByRole('button',{name:'Lưu thay đổi',exact:true})).toBeDisabled();
  skillsState='ok';await page.getByRole('dialog').getByRole('button',{name:'Thử lại',exact:true}).click();
  await expect(page.getByRole('checkbox',{name:'Phục vụ',exact:true})).toBeChecked();
  assert.equal(await page.getByRole('combobox',{name:'Cấp độ Phục vụ',exact:true}).inputValue(),'3');
  failPatch=true;await page.getByRole('button',{name:'Lưu thay đổi',exact:true}).click();
  await page.getByRole('dialog').getByRole('alert').getByText('Hồ sơ đã thay đổi. Hãy tải lại.',{exact:true}).waitFor();
  assert.equal(await page.getByLabel('Họ và tên',{exact:true}).inputValue(),'Đổi tên an toàn');
  assert.deepEqual(writes[0].skills,[{skill_id:'skill',level:3}]);
  failPatch=false;await page.getByRole('button',{name:'Lưu thay đổi',exact:true}).click();
  await expect(page.getByRole('dialog')).toHaveCount(0); assert.equal(writes.length,2);
  await page.getByRole('button',{name:'Sửa Nhân viên kiểm thử',exact:true}).click();
  await page.keyboard.press('Escape'); await expect(page.getByRole('dialog')).toHaveCount(0);
  await expect(page.getByRole('button',{name:'Sửa Nhân viên kiểm thử',exact:true})).toBeFocused();
  await page.getByRole('button',{name:'Mời đăng ký Nhân viên kiểm thử',exact:true}).click();
  await page.getByRole('button',{name:'Tạo mã mời',exact:true}).click();
  await expect.poll(()=>invitationWrites).toBe(1);
  await page.keyboard.press('Escape');await expect(page.getByRole('dialog')).toHaveCount(0);
  await page.getByRole('button',{name:'Mời đăng ký Nhân viên khác',exact:true}).click();
  const oldInvitationResponse=page.waitForResponse(response=>response.url().endsWith('/employees/employee/account-invitation'));
  releaseInvitation();
  await oldInvitationResponse;
  await page.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve))));
  await page.getByRole('button',{name:'Tạo mã mời',exact:true}).waitFor();
  await expect(page.getByLabel('Mã mời (chỉ hiển thị trong lần tạo này)',{exact:true})).toHaveCount(0);
  await page.getByRole('button',{name:'Tạo mã mời',exact:true}).click();
  await expect(page.getByLabel('Mã mời (chỉ hiển thị trong lần tạo này)',{exact:true})).toHaveValue('employee-two-invitation-fixture-only');
  await page.keyboard.press('Escape');await expect(page.getByRole('dialog')).toHaveCount(0);
  await page.getByRole('button',{name:'Mời đăng ký Nhân viên kiểm thử',exact:true}).click();
  await page.getByRole('button',{name:'Tạo mã mời',exact:true}).click();
  await expect.poll(()=>invitationWrites).toBe(3);
  await page.keyboard.press('Escape');await expect(page.getByRole('dialog')).toHaveCount(0);
  await page.getByRole('button',{name:'Mời đăng ký Nhân viên kiểm thử',exact:true}).click();
  const sameEmployeeOldResponse=page.waitForResponse(response=>response.url().endsWith('/employees/employee/account-invitation'));
  releaseInvitation();await sameEmployeeOldResponse;
  await page.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve))));
  await expect(page.getByLabel('Mã mời (chỉ hiển thị trong lần tạo này)',{exact:true})).toHaveCount(0);
  await page.getByRole('button',{name:'Tạo mã mời',exact:true}).waitFor();
  await page.keyboard.press('Escape');await expect(page.getByRole('dialog')).toHaveCount(0);
  patchState='held';await page.getByRole('button',{name:'Sửa Nhân viên kiểm thử',exact:true}).click();
  await page.getByLabel('Họ và tên',{exact:true}).fill('Tên A đang lưu');
  await page.getByRole('button',{name:'Lưu thay đổi',exact:true}).click();
  await expect.poll(()=>writes.length).toBe(3);
  await page.keyboard.press('Escape');await expect(page.getByRole('dialog')).toHaveCount(0);
  await page.getByRole('button',{name:'Sửa Nhân viên khác',exact:true}).click();
  await page.getByLabel('Họ và tên',{exact:true}).fill('Bản nháp B phải được giữ');
  const oldEditResponse=page.waitForResponse(response=>response.url().endsWith('/employees/employee')&&response.request().method()==='PATCH');
  patchState='normal';releasePatch();await oldEditResponse;
  await page.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve))));
  await expect(page.getByRole('dialog')).toHaveCount(1);
  await expect(page.getByLabel('Họ và tên',{exact:true})).toHaveValue('Bản nháp B phải được giữ');
  await page.keyboard.press('Escape');await expect(page.getByRole('dialog')).toHaveCount(0);
  await page.getByRole('button',{name:'Lưu trữ Nhân viên kiểm thử',exact:true}).click();
  await page.getByRole('button',{name:'Xác nhận lưu trữ',exact:true}).click();
  await expect.poll(()=>archiveWrites).toBe(1);
  await page.keyboard.press('Escape');await expect(page.getByRole('dialog')).toHaveCount(0);
  await page.getByRole('button',{name:'Lưu trữ Nhân viên khác',exact:true}).click();
  const oldArchiveResponse=page.waitForResponse(response=>new URL(response.url()).pathname.endsWith('/employees/employee')&&response.request().method()==='DELETE');
  releaseArchive();await oldArchiveResponse;
  await page.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve))));
  await expect(page.getByRole('dialog')).toHaveCount(1);
  await page.getByRole('dialog').getByText('Nhân viên khác',{exact:true}).waitFor();
  assert.equal(archiveWrites,1);
  await page.keyboard.press('Escape');await expect(page.getByRole('dialog')).toHaveCount(0);
  await page.screenshot({path:path.join(evidence,`${production?'production-':''}employees-${width}.png`),fullPage:true});
  assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth),false);
  if (employeesOnly) {
    assert.deepEqual(errors, []);
    report.push({width, scope:'employees only', checks:['disabled while skills missing','error retains form and skills','retry succeeds','focus restored','late invitation cannot affect another employee or reopened dialog','late edit/archive cannot affect another dialog','no horizontal overflow'],pageErrors:errors});
    await context.close();
    continue;
  }

  await go('profiles');
  await page.getByRole('button',{name:'Cập nhật công việc',exact:true}).first().click();
  await expect(page.getByRole('button',{name:'Lưu công việc',exact:true})).toBeDisabled();
  departmentsState='fail';releaseDepartments();
  await page.getByRole('dialog').getByRole('alert').getByText('Không tải được bộ phận kiểm thử.',{exact:true}).waitFor();
  await expect(page.getByRole('button',{name:'Lưu công việc',exact:true})).toBeDisabled();
  departmentsState='ok';await page.getByRole('dialog').getByRole('button',{name:'Thử lại',exact:true}).click();
  await expect(page.getByLabel('Bộ phận',{exact:true})).toHaveValue('archived');
  await page.getByLabel('Chức vụ',{exact:true}).fill('Tổ trưởng phục vụ');
  await page.getByLabel('Lý do thay đổi',{exact:true}).fill('Điều chỉnh vị trí kiểm thử');
  await page.getByRole('dialog').getByRole('button',{name:'Lưu công việc',exact:true}).click();
  await expect(page.getByRole('dialog')).toHaveCount(0);
  assert.equal(writes.at(-1).department_id,'archived');
  assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth),false);
  if(profilesOnly){
    report.push({width,scope:'employees and profiles',checks:['employee object actions','department loading blocks save','department error retry','archived department retained','employment update'],pageErrors:errors});
    await context.close();continue;
  }

  employeeSession=true;await go('availability');
  await expect(page.getByLabel('Từ (giờ Việt Nam)',{exact:true})).toHaveValue('2026-11-16T07:00');
  await page.getByLabel('Từ (giờ Việt Nam)',{exact:true}).fill('2026-11-16T08:00');
  await page.getByRole('button',{name:'Đăng ký',exact:true}).click();
  await page.getByRole('button',{name:'Đã đăng ký',exact:true}).waitFor();
  await expect(page.getByLabel('Từ (giờ Việt Nam)',{exact:true})).toHaveValue('2026-11-16T08:00');
  await page.getByRole('button',{name:'Lưu khoảng rảnh',exact:true}).click();
  await expect(page.getByRole('button',{name:'Đang xử lý…',exact:true})).toBeDisabled();
  await page.getByLabel('Từ (giờ Việt Nam)',{exact:true}).fill('2026-11-16T09:00');
  assert.equal(availabilityWrites,1);availabilityState='ok';releaseAvailability();
  await expect(page.getByRole('button',{name:'Lưu khoảng rảnh',exact:true})).toBeEnabled();
  await expect(page.getByLabel('Từ (giờ Việt Nam)',{exact:true})).toHaveValue('2026-11-16T09:00');
  await expect(page.getByText('Đã lưu khoảng rảnh.',{exact:true})).toHaveCount(0);
  if(production)await page.getByRole('combobox',{name:'Tuần làm việc',exact:true}).selectOption('week-two');
  else await page.evaluate(()=>window.qa.switchPeriod());
  await expect(page.getByLabel('Từ (giờ Việt Nam)',{exact:true})).toHaveValue('2026-11-23T10:00');
  assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth),false);

  employeeSession=false;await page.goto('http://khub.test/schedule'+(production?'':'?mode=app'));
  await page.getByRole('button',{name:/Vị trí tuần một/}).click();
  await page.getByRole('button',{name:'Gợi ý nhân viên',exact:true}).click();
  await page.getByText('Gợi ý tuần một theo quy tắc',{exact:true}).waitFor();
  await page.locator('select[aria-label="Tuần làm việc"]').selectOption('week-two');
  await expect(page.getByRole('dialog')).toHaveCount(0);
  await page.getByRole('button',{name:/Vị trí tuần hai/}).click();
  await expect(page.getByText('Gợi ý tuần một theo quy tắc',{exact:true})).toHaveCount(0);
  await page.getByRole('heading',{name:'Ca tuần hai · Vị trí tuần hai',exact:true}).waitFor();
  await page.keyboard.press('Escape');
  await expect(page.getByRole('dialog')).toHaveCount(0);
  await page.goto('http://khub.test/app'+(production?'':'?mode=app'));
  await page.getByRole('button',{name:'Thông báo',exact:true}).click();
  await page.getByRole('button',{name:/Thông báo kiểm thử/}).click();
  await page.getByRole('alert').getByText('Không thể đọc thông báo kiểm thử.',{exact:true}).waitFor();
  notificationState='held';
  await page.getByRole('button',{name:/Thông báo kiểm thử/}).evaluate(button=>{button.click();button.click();});
  await expect(page.getByRole('button',{name:/Thông báo kiểm thử/})).toBeDisabled();
  assert.equal(notificationWrites,2);notificationState='ok';releaseNotification();
  await expect(page.getByRole('button',{name:/Thông báo kiểm thử/})).toBeEnabled();
  await page.getByRole('button',{name:/Thông báo kiểm thử/}).click(); assert.equal(notificationWrites,2);
  await page.keyboard.press('Escape');
  if(width===360)await page.getByRole('button',{name:'Mở điều hướng',exact:true}).click();
  await page.getByRole('button',{name:'Đăng xuất',exact:true}).click();
  const confirmExit=page.getByRole('dialog',{name:'Xác nhận đăng xuất'});
  await confirmExit.getByRole('button',{name:'Hủy'}).click();
  assert.equal(logoutWrites,0);
  await page.getByRole('button',{name:'Đăng xuất',exact:true}).click();
  await confirmExit.getByRole('button',{name:'Đăng xuất',exact:true}).click();
  await page.getByRole('alert').getByText('Không thể đăng xuất kiểm thử.',{exact:true}).waitFor();
  await expect(page.getByRole('button',{name:'Đăng xuất',exact:true})).toBeVisible();
  logoutState='held';await page.getByRole('button',{name:'Đăng xuất',exact:true}).evaluate(button=>{button.click();button.click();});
  await expect.poll(()=>logoutWrites).toBe(2);logoutState='ok';releaseLogout();
  await page.getByRole('heading',{name:'Đăng nhập',exact:true}).waitFor();
  assert.equal(logoutWrites,2);
  assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth),false);

  await go('login');
  await page.getByLabel('Tài khoản',{exact:true}).fill('qa-user');
  await page.getByLabel('Mật khẩu',{exact:true}).fill('Wrong-password-QA');
  await page.getByRole('button',{name:'Hiện mật khẩu',exact:true}).click();
  assert.equal(await page.getByLabel('Mật khẩu',{exact:true}).getAttribute('type'),'text');
  await page.getByRole('button',{name:'Ẩn mật khẩu',exact:true}).click();
  await page.getByRole('button',{name:'Đăng nhập',exact:true}).click();
  await page.getByRole('alert').getByText('Tài khoản hoặc mật khẩu không đúng.',{exact:true}).waitFor();
  const loginButton=page.getByRole('button',{name:'Đăng nhập',exact:true});
  await page.getByLabel('Tài khoản',{exact:true}).focus();
  const loginColor=await loginButton.evaluate(button=>getComputedStyle(button).backgroundColor);
  const loginBackground=await loginButton.evaluate(button=>getComputedStyle(button).backgroundImage);
  await loginButton.hover();
  await page.waitForTimeout(250);
  const loginHover=await loginButton.evaluate(button=>getComputedStyle(button).backgroundColor);
  assert.equal(loginHover,'rgb(7, 81, 138)');
  await expect(page.getByRole('button',{name:'Tiếp tục với Google',exact:false})).toBeDisabled();
  assert.equal(await page.locator('.portal-hero-image').evaluate(img=>img.complete&&img.naturalWidth>0),true);
  await page.screenshot({path:path.join(evidence,`${production?'production-':''}login-${width}.png`),fullPage:true});
  assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth),false);
  await go('register');
  await page.getByLabel('Mã mời từ quản lý',{exact:true}).fill('a'.repeat(32));
  await page.getByLabel('Tài khoản',{exact:true}).fill('qa-user');
  await page.getByLabel('Mật khẩu mới',{exact:true}).fill('One-password-QA');
  await page.getByLabel('Xác nhận mật khẩu',{exact:true}).fill('Other-password-QA');
  await page.getByRole('button',{name:'Tạo tài khoản của tôi',exact:true}).click();
  await page.getByRole('alert').getByText('Mật khẩu xác nhận chưa khớp. Vui lòng kiểm tra lại.',{exact:true}).waitFor();
  await page.screenshot({path:path.join(evidence,`${production?'production-':''}register-${width}.png`),fullPage:true});
  assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth),false);
  assert.deepEqual(errors,[]);
  report.push({width,api:'intercepted fixtures',css:production?'Vite production JS/CSS':'source CSS via esbuild (Tailwind directives omitted)',loginColor,loginBackground,loginHover,checks:[...(!production?['same-tick duplicate submit','disabled dispatch blocked','failure preserves form and retry']:[]),'skills loading/save guard','skills failure/retry retains selected level','409 preserves entered values','modal Escape/focus return','invitation response remains bound to originating employee','invitation close/reopen same employee ignores old generation','late employee save cannot close replacement editor','late archive cannot close replacement confirmation','department loading/error save guard','archived department retained on employment update','availability unsaved draft survives preference refresh','availability pending save preserves newer edits','availability period switch resets draft','schedule week switch clears old requirement and recommendations','notification failure/retry and duplicate guard','read notification no duplicate write','logout failure retains session and retry succeeds','password toggle','login inline error','dark blue login hover','Google configuration state','register mismatch blocked','auth image decoded','no horizontal overflow'],pageErrors:errors});
  await context.close();
 }
 await fs.writeFile(path.join(evidence,employeesOnly?'employees-ui-results.json':production?'production-ui-results.json':'ui-results.json'),JSON.stringify(report,null,2));console.log(JSON.stringify(report));
}finally{await browser.close();}
