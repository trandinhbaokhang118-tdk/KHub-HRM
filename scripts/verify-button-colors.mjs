// Computed-color audit of actual Vite pages and shared controls. API fixtures are
// read-only browser intercepts; this does not certify backend workflows.
import { createRequire } from 'node:module';
import fs from 'node:fs/promises';
import path from 'node:path';
const require = createRequire(new URL('../frontend/package.json', import.meta.url));
const { chromium } = require('@playwright/test');
const root = path.resolve(import.meta.dirname, '..');
const dir = path.join(root, 'docs/verification/button-colors-2026-11-17');
await fs.mkdir(dir, { recursive: true });
const before = process.argv.includes('--before');
const production = process.argv.includes('--production');
const publicOnly = process.argv.includes('--public-only');
const browser = await chromium.launch({ channel: 'msedge', headless: true });
const results = [], errors = [];
const measure = el => {
  const parse = s => (s.match(/[\d.]+/g) || []).map(Number);
  const blend = (fg, bg) => { const a = fg[3] ?? 1; return fg.slice(0, 3).map((v, i) => v * a + bg[i] * (1-a)); };
  const lum = c => c.map(v => { v /= 255; return v <= .04045 ? v/12.92 : ((v+.055)/1.055)**2.4; }).reduce((s,v,i)=>s+v*[.2126,.7152,.0722][i],0);
  const s = getComputedStyle(el), layers = [];
  for(let p=el;p;p=p.parentElement) layers.unshift(parse(getComputedStyle(p).backgroundColor));
  let bg=[255,255,255]; for(const layer of layers) bg=blend(layer,bg);
  const fg=blend(parse(s.color),bg), a=lum(fg), b=lum(bg);
  return { color:s.color, background:s.backgroundColor, image:s.backgroundImage, contrast:Math.round((Math.max(a,b)+.05)/(Math.min(a,b)+.05)*100)/100,
    disabled:el.matches(':disabled'), outline:s.outlineStyle, outlineWidth:s.outlineWidth, opacity:s.opacity };
};
try {
 for(const width of [1440,360]) {
  const context=await browser.newContext({viewport:{width,height:900},reducedMotion:'reduce',serviceWorkers:'block'});
  const page=await context.newPage();
  if(production) await page.route('**/*',async route=>{
   const u=new URL(route.request().url());
   if(u.hostname!=='localhost'||u.pathname.startsWith('/api/')||u.pathname.startsWith('/src/'))return route.continue();
   const asset=u.pathname.startsWith('/assets/')||/\.(png|svg|woff2|woff|ico)$/.test(u.pathname);
   const filename=path.join(root,'frontend/dist',asset?u.pathname:'index.html');
   try {return route.fulfill({body:await fs.readFile(filename),contentType:asset?(filename.endsWith('.css')?'text/css':filename.endsWith('.js')?'text/javascript':filename.endsWith('.svg')?'image/svg+xml':filename.endsWith('.png')?'image/png':'application/octet-stream'):'text/html'});}catch{return route.fulfill({status:404,body:''});}
  });
  page.on('pageerror',e=>errors.push(e.message));
  let role=null;
  await page.route('**/api/**',route=>{
   const p=new URL(route.request().url()).pathname.replace('/api/v1','');
   const branch={id:'branch',name:'Cơ sở kiểm tra màu',address:'Địa chỉ kiểm thử',active:true,demo:true,version:1,revision:1,employee_count:0,owner_name:'Chủ kiểm thử',rest_minutes:480,daily_minutes:480};
   let status=200, body=[];
   if(p==='/auth/refresh'){status=role?200:401;body=role?{access_token:'color-audit-fixture'}:{};}
   else if(p==='/me')body={id:'audit',name:'Kiểm tra màu',role,can_manage_branch:role==='owner',employee_id:role==='employee'?'employee':null,mfa_enabled:true,mfa_verified:true,branch};
   else if(p==='/branches')body=[branch];
   else if(p==='/periods')body=[{id:'week',start_at:'2026-11-16T00:00:00Z',end_at:'2026-11-23T00:00:00Z',deadline:'2026-11-20T00:00:00Z',registration_open:true}];
   else if(p==='/reports')body={items:[],total_minutes:0,total_assignments:0,published_revision:null};
   else if(['/employees','/organizations','/profile-requests','/staff-tasks','/incidents','/leave-requests','/attendance/corrections','/payroll'].includes(p))body={items:[],total:0};
   else if(p==='/attendance/work')body={month:'2026-11',seconds:0,days:[]};
   else if(p.includes('/registration-qr')){status=503;body={message:'Lỗi tải QR kiểm thử'};}
   return route.fulfill({status,contentType:'application/json',body:JSON.stringify(body)});
  });
  const cdp=await context.newCDPSession(page); await cdp.send('DOM.enable'); await cdp.send('CSS.enable');
  async function audit(label) {
   await page.addStyleTag({content:'*,*::before,*::after{transition:none!important;animation:none!important}'});
   const controls=page.locator('button,a,summary');
   const count=await controls.count();
   const {root:doc}=await cdp.send('DOM.getDocument');
   for(let i=0;i<count;i++) {
    const el=controls.nth(i); if(!await el.isVisible())continue;
    if(!((await el.innerText()).trim()||await el.getAttribute('aria-label')))continue;
    const id=`audit-${i}`; await el.evaluate((e,id)=>e.setAttribute('data-color-audit',id),id);
    const {nodeId}=await cdp.send('DOM.querySelector',{nodeId:doc.nodeId,selector:`[data-color-audit="${id}"]`});
    const name=(await el.innerText()).trim().slice(0,70)||await el.getAttribute('aria-label')||await el.getAttribute('class');
    const states={};
    for(const [state,forcedPseudoClasses] of [['normal',[]],['hover',['hover']],['active',['hover','active']],['focus',['focus-visible']]]) {
     await cdp.send('CSS.forcePseudoState',{nodeId,forcedPseudoClasses}); states[state]=await el.evaluate(measure);
     if(!before&&label==='/quan-ly-nhan-su-khub'&&name==='Đăng nhập'&&state==='hover')await page.screenshot({path:path.join(dir,`login-nav-hover-${width}.png`)});
    }
    await cdp.send('CSS.forcePseudoState',{nodeId,forcedPseudoClasses:[]});
    results.push({page:label,width,name,classes:await el.getAttribute('class'),states});
   }
  }
  for(const url of ['/quan-ly-nhan-su-khub','/about','/help','/contact','/login','/register','/forgot-password','/activate-owner']) {
   await page.goto(`http://localhost:5173${url}`); await page.locator('.public-site,.auth-portal').waitFor();
   if(width===360&&await page.locator('.public-menu-toggle').isVisible()){
    await page.locator('.public-menu-toggle').click(); await page.locator('.public-nav.is-open').waitFor();
   }
   await audit(url);
   if(await page.locator('.portal-locale summary').isVisible()){
    await page.locator('.portal-locale summary').click();
    await page.locator('.portal-language-options button').first().waitFor();
    await audit(`${url}:language-menu`);
    await page.locator('.portal-locale summary').click();
   }
   if(!before&&['/quan-ly-nhan-su-khub','/login'].includes(url))await page.screenshot({path:path.join(dir,`${url.slice(1)}-${width}.png`)});
  }
  if(!before) {
   // Client navigation retains lazy CSS, exposing import-order regressions.
   await page.goto('http://localhost:5173/quan-ly-nhan-su-khub');
   if(width===360){await page.locator('.public-menu-toggle').click();await page.locator('.public-nav.is-open').waitFor();}
   await page.locator('.public-nav-login').click(); await page.locator('.auth-portal').waitFor();
   await audit('landing-to-login');
   for(const actor of production||publicOnly?[]:['owner','employee','admin']) {
    role=actor;
    const urls=actor==='admin'?['/app']:actor==='employee'?['/app','/availability','/my-schedule','/swaps','/leave','/tasks','/attendance','/payroll','/profiles','/settings']:['/app','/branches','/organization','/employees','/profiles','/shifts','/schedule','/swaps','/leave','/tasks','/incidents','/attendance','/payroll','/reports','/settings'];
    for(const url of urls) {
     await page.goto(`http://localhost:5173${url}`);
     await page.locator('.sidebar,.admin-workspace').first().waitFor({state:'attached'});
     if(width===360&&actor!=='admin'){
      await page.locator('.menu-toggle').click();await page.locator('.sidebar').waitFor();
     }
     await page.waitForLoadState('networkidle');
     await audit(`${actor}:${url}`);
     console.log(`${width} ${actor}:${url}`);
    }
   }
  }
  // Use the same loaded styles and actual shared classes, including combinations
  // used by modal actions, scheduling, navigation and branch onboarding.
  await page.evaluate(()=>{document.querySelector('#root').innerHTML=`<main style="padding:24px;background:#fff;color:#342e2b">
   <div id="variants"><button class="button">Lưu</button><button class="button secondary">Hủy</button><button class="button danger">Xóa</button><button class="button secondary danger">Lưu trữ</button><button class="text-button">Xem</button><button class="text-button danger">Bỏ gán</button><button class="icon-button">✕</button><button class="icon-button danger">✕</button><button class="button" disabled>Đang lưu</button><button class="icon-button" disabled>✕</button><button class="public-button public-button-primary" disabled>Gửi</button></div>
   <aside class="sidebar" style="position:static"><nav><a href="#" class="active">Đang chọn</a><a href="#">Nhân viên</a></nav><div class="sidebar-bottom"><button disabled>Đăng xuất</button></div></aside>
   <section class="branch-onboarding"><button class="button">Tiếp tục</button><button class="button secondary">Quay lại</button></section>
   <section class="auth-portal"><div class="portal-entry"><a class="portal-primary-link" href="#">Quay lại đăng nhập</a></div></section></main>`;});
  await audit('shared-variants');
  await context.close();
 }
 const failures=results.flatMap(r=>Object.entries(r.states).filter(([state,s])=>!s.disabled&&s.image==='none'&&s.contrast<4.5).map(([state,s])=>({page:r.page,width:r.width,name:r.name,state,contrast:s.contrast,color:s.color,background:s.background})));
 const disabledChanges=results.filter(r=>r.states.normal.disabled&&JSON.stringify({...r.states.normal,outline:'',outlineWidth:''})!==JSON.stringify({...r.states.hover,outline:'',outlineWidth:''}));
 const focusFailures=results.filter(r=>!r.states.normal.disabled&&(r.states.focus.outline==='none'||r.states.focus.outlineWidth==='0px'));
 const report={mode:before?'before':production?'production':publicOnly?'public-source':'after',controls:results.length,failures,disabledChanges,focusFailures,errors,results};
 await fs.writeFile(path.join(dir,`${report.mode}.json`),JSON.stringify(report,null,2));
 console.log(JSON.stringify({mode:report.mode,controls:results.length,failures,disabledChanges:disabledChanges.map(r=>r.name),focusFailures:focusFailures.map(r=>r.name),errors}));
 if(!before&&(failures.length||disabledChanges.length||focusFailures.length||errors.length))process.exitCode=1;
} finally {await browser.close();}
