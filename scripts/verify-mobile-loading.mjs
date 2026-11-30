import {createRequire} from 'node:module';
import fs from 'node:fs/promises';
import assert from 'node:assert/strict';
const require=createRequire(new URL('../frontend/package.json',import.meta.url));
const {build}=require('esbuild');
const {chromium}=require('@playwright/test');
const dir=new URL('../.run/ribbon-loading/',import.meta.url);
await fs.mkdir(dir,{recursive:true});
await fs.mkdir(new URL('../docs/verification/mobile-loading/',import.meta.url),{recursive:true});
await build({stdin:{contents:`import React from 'react';import {createRoot} from 'react-dom/client';import {CoffeeLoading} from './frontend/src/experience';import './frontend/src/auth-experience.css';createRoot(document.getElementById('root')).render(<React.StrictMode><CoffeeLoading full/></React.StrictMode>);`,loader:'tsx',resolveDir:process.cwd()},nodePaths:['frontend/node_modules'],bundle:true,jsx:'automatic',outdir:dir.pathname.slice(1),format:'iife'});
const js=await fs.readFile(new URL('stdin.js',dir),'utf8');
const css=await fs.readFile(new URL('stdin.css',dir),'utf8');
const browser=await chromium.launch({executablePath:process.env.QA_CHROME_PATH || 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',headless:true});
try {
 for(const [width,motion] of [[360,'no-preference'],[390,'no-preference'],[360,'reduce'],[1440,'no-preference']]) {
 const page=await browser.newPage({viewport:{width,height:780},reducedMotion:motion});
 const errors=[];page.on('pageerror',e=>errors.push(e.message));
 await page.route('http://khub.test/**',r=>r.fulfill({contentType:'text/html',body:`<style>*{box-sizing:border-box}body{margin:0;font-family:Arial}${css}</style><div id="root"></div><script>${js}</script>`}));
 await page.goto('http://khub.test/');
 await page.locator('[role=status]').waitFor();
 const mobile=width<=640;
 assert.equal(await page.locator('.ribbon-loading-stage').isVisible(),mobile);
 assert.equal(await page.locator('.loading-cup-stage').isVisible(),!mobile);
 if(mobile && motion==='no-preference') {
 await page.waitForTimeout(1100);
 await page.screenshot({path:`docs/verification/mobile-loading/${width}-assembling.png`});
 await page.waitForTimeout(5100);
 }
 const state=await page.evaluate(()=>({overflow:document.documentElement.scrollWidth>innerWidth,animations:document.getAnimations().filter(a=>a.playState==='running').length,logo:getComputedStyle(document.querySelector('.ribbon-loading-logo')).transform}));
 assert.equal(state.overflow,false);assert.deepEqual(errors,[]);
 if(motion==='reduce') assert.equal(await page.locator('.ribbon-loading-stage').evaluate(el=>el.getAnimations({subtree:true}).length),0);
 await page.screenshot({path:`docs/verification/mobile-loading/${width}-${motion}.png`});
 console.log(JSON.stringify({width,motion,...state,errors}));await page.close();
 }
}finally{await browser.close();}

