import {readFile,writeFile,mkdir} from 'node:fs/promises';
import {spawn} from 'node:child_process';
const phase=process.argv[2]||'source';if(!['source','production'].includes(phase))throw Error('source or production');
const origin=phase==='production'?'http://localhost:4173':'http://localhost:5173';
const names=['action-permissions','dashboard-reference','approvals','employee-sidebar','recruitment','contracts','schedule-sidebar','settings-sidebar','attendance-sidebar','task-sidebar','internal-posts','payroll-sidebar','hr-reports','payroll-policy','catalog-sidebar','private-files','contract-documents','google-oauth','approval-workflows','payroll-formulas','attendance-device','camera-sdk','workflow-guards'];
const dir=new URL(`../docs/verification/remaining-hrm-2026-11-18/${phase}-final/`,import.meta.url);await mkdir(dir,{recursive:true});
const supplement=`
const qaNewPath=new URL(route.request().url()).pathname.replace('/api/v1','');
if(Array.isArray(body) && route.request().method()==='GET'){
 if(['/attendance-device/sessions','/attendance-device/faces','/attendance-device/managed-devices','/approval-cases'].includes(qaNewPath))body={items:[],total:0};
 else if(qaNewPath==='/attendance-device/policy')body={version:0,config:null,face_provider_configured:false};
 else if(qaNewPath==='/attendance-device/status')body={policy:null,policy_version:0,face_provider_configured:false,face:null,devices:[],open_session:null,shifts:[]};
 else if(qaNewPath==='/approval-workflows'&&!body.length)body=['leave','attendance','profile','task','swap'].map(kind=>({kind,version:0,active:false,steps:[],reason:''}));
}
`;
let results=[];
if(process.argv.includes("--resume")){try{const old=JSON.parse(await readFile(new URL("results.json",dir),"utf8"));await writeFile(new URL(`attempt-${Date.now()}.json`,dir),JSON.stringify(old,null,2));results=old.results.filter(row=>row.exit_code===0);}catch{}}
const only=process.argv.find(arg=>arg.startsWith("--only="))?.slice(7).split(",");
for(const name of names){if(only&&!only.includes(name))continue;if(results.some(row=>row.name===name))continue;let source=await readFile(new URL(`./verify-${name}.mjs`,import.meta.url),'utf8');
 source=source.replaceAll('http://localhost:5173',origin);
 source=source.replace(/new URL\(\s*(['"`])\.\.\/docs\/verification\/[\s\S]*?\1,\s*import.meta.url\)/g,`new URL("../docs/verification/remaining-hrm-2026-11-18/${phase}-final/${name}/",import.meta.url)`);
 source=source.replace(/await route\.fulfill\(\{\s*status,\s*contentType/g,supplement+'await route.fulfill({status,contentType');
 if(name==='attendance-sidebar')source=source.replaceAll('Công điều chỉnh đã duyệt','Công thực đã duyệt');
 source=source.replaceAll('await page.screenshot(',`await page.evaluate(()=>{if(document.querySelector('[role="dialog"]'))return;const heading=document.querySelector('main h1');if(heading){heading.setAttribute('tabindex','-1');heading.focus({preventScroll:true});}scrollTo(0,0);});await page.screenshot(`);
 const temporary=new URL(`../.run/qa-final-${phase}-${name}.mjs`,import.meta.url);await writeFile(temporary,source);
 const start=Date.now();const result=await new Promise(resolve=>{let output='';const child=spawn(process.execPath,[temporary.pathname.replace(/^\/(\w:)/,'$1')],{cwd:new URL('..',import.meta.url),windowsHide:true,env:{...process.env,APP_BASE_URL:origin}});child.stdout.on('data',d=>output+=d);child.stderr.on('data',d=>output+=d);const timeout=setTimeout(()=>child.kill(),150000);child.on('close',code=>{clearTimeout(timeout);resolve({code,output});});});
 await writeFile(new URL(`${name}.log`,dir),result.output);const row={name,exit_code:result.code,seconds:(Date.now()-start)/1000};results.push(row);console.log(JSON.stringify(row));await writeFile(new URL('results.json',dir),JSON.stringify({phase,scope:'Actual React source/bundle with API fixtures; PG separately tested; no cloud or physical UAT',results},null,2));if(result.code!==0){console.log(result.output.slice(-3500));process.exitCode=1;break;}
}
