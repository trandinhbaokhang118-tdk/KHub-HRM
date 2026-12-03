import {createRequire} from 'node:module';
import fs from 'node:fs/promises';
import assert from 'node:assert/strict';
const require=createRequire(new URL('../frontend/package.json',import.meta.url));
const {build}=require('esbuild');
const {chromium,expect}=require('@playwright/test');
const out='docs/verification/registration-password-2026-12-04';
await fs.mkdir(out,{recursive:true});
const bundle=await build({stdin:{contents:`import React from 'react';import{createRoot}from'react-dom/client';import{MemoryRouter}from'react-router-dom';import{QueryClient,QueryClientProvider}from'@tanstack/react-query';import{WorkspaceContext}from'./workspace';import{AuthPage}from'./pages/Auth';import './fonts.css';import './styles.css';const me={role:'owner',name:'Owner',branch:{id:'branch',name:'Branch'}};createRoot(document.getElementById('root')).render(<MemoryRouter><QueryClientProvider client={new QueryClient({defaultOptions:{queries:{retry:false}}})}><WorkspaceContext.Provider value={{me,refresh:async()=>{}}}><AuthPage mode="register" onLogin={()=>{}}/></WorkspaceContext.Provider></QueryClientProvider></MemoryRouter>);`,resolveDir:new URL('../frontend/src',import.meta.url).pathname.replace(/^\/(.:)/,'$1'),loader:'tsx'},plugins:[{name:'public-fonts',setup(b){b.onResolve({filter:/^\/fonts\//},args=>({path:new URL('../frontend/public'+args.path,import.meta.url).pathname.replace(/^\/(.:)/,'$1')}));}}],outfile:'positions.js',conditions:['style'],bundle:true,write:false,format:'iife',jsx:'automatic',loader:{'.woff2':'dataurl','.woff':'dataurl'}});
const browser=await chromium.launch({channel:'msedge',headless:true});const results=[];
try { for(const width of [1440,390]) {
const page=await browser.newPage({viewport:{width,height:1000}});const errors=[];page.on('pageerror',e=>errors.push(e.message));
await page.route('http://khub.test/**',r=>r.fulfill({contentType:'text/html',body:'<html><body><div id="root"></div></body></html>'}));
await page.goto('http://khub.test');for(const file of bundle.outputFiles){if(file.path.endsWith('.css'))await page.addStyleTag({content:file.text});else await page.addScriptTag({content:file.text});}
const input=page.locator('input[name=password]');await expect(input).toHaveAttribute('minlength','8');
const meter=page.getByRole('meter');
for(const [value,count] of [['abc',1],['abc1',2],['abc1!',3],['Abcd123!',4]]) {
 await input.fill(value);await expect(meter).toHaveAttribute('aria-valuenow',String(count));
 const color=await page.locator('.password-strength-track>span').evaluate(el=>getComputedStyle(el).backgroundColor);
 assert.equal(color,{'1':'rgb(180, 35, 24)','2':'rgb(198, 83, 9)','3':'rgb(194, 154, 18)','4':'rgb(33, 132, 60)'}[count]);
}
assert.equal(await input.evaluate(el=>el.checkValidity()),true);
await page.locator('input[name=confirm]').fill('Abcd123!');assert.equal(await page.locator('input[name=confirm]').evaluate(el=>el.checkValidity()),true);
await input.fill('abcdefgh');assert.equal(await input.evaluate(el=>el.checkValidity()),false);
await input.fill('Abcd123!');await page.screenshot({path:`${out}/strong-${width}.png`,fullPage:true});
assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth),false);assert.deepEqual(errors,[]);results.push({width,fourColors:true,eightAccepted:true,lettersOnlyRejected:true,confirmEightAccepted:true,errors});await page.close();
}}finally{await browser.close();}
await fs.writeFile(`${out}/results.json`,JSON.stringify(results,null,2));console.log(JSON.stringify(results));
