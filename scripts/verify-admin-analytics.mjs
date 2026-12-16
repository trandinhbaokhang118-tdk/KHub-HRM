import {createRequire} from "node:module";
import fs from "node:fs/promises";
const require=createRequire(new URL("../frontend/package.json",import.meta.url));
const {chromium,expect}=require("@playwright/test");
const dir=process.env.KHUB_ADMIN_EVIDENCE || ".run/admin-real-income";
await fs.mkdir(dir,{recursive:true});
const browser=await chromium.launch({channel:"msedge",headless:true});
const results=[];
try {
 for(const width of [390,1440]) {
  const page=await browser.newPage({serviceWorkers:"block",viewport:{width,height:1000},reducedMotion:width===390?"reduce":"no-preference",timezoneId:"America/New_York"});
  const errors=[];page.on("pageerror",e=>errors.push(e.message));
  let analyticsReads=0, fail=false;
  const metric=(current,previous)=>({current,previous,delta:current-previous,percent:previous>0?Math.round((current-previous)/previous*10000)/100:null});
  await page.route("**/api/**",async route=>{
    const req=route.request(),url=new URL(req.url()),p=url.pathname.replace("/api/v1","");let body=[],status=200;
    if(p==="/auth/refresh")body={access_token:"fixture"};
    else if(p==="/me")body={id:"admin",name:"Quản trị kiểm thử",role:"admin",mfa_enabled:true,mfa_verified:true,branch:{id:"b",name:"KHub",revision:1}};
    else if(p==="/branches")body=[{id:"b",name:"Cơ sở thử",address:"Địa chỉ thử",active:true,owner_name:"Chủ thử",version:1},{id:"c",name:"Cơ sở thứ hai",address:"Địa chỉ thử",active:true,owner_name:"Chủ thử",version:1},{id:"d",name:"Cơ sở khóa",address:"Địa chỉ thử",active:false,owner_name:"Chủ thử",version:1}];
    else if(p==="/organizations")body={items:[{id:"org",name:"Doanh nghiệp thử",active:true,owner_active:true,owner_name:"Chủ thử",branch_count:1}],total:1};
    else if(p==="/admin/accounts/owner/owned-branches")body=[{id:"b",name:"Cơ sở thử",active:true},{id:"c",name:"Cơ sở thứ hai",active:true}];
    else if(p==="/admin/accounts"){
      const branch=url.searchParams.get("branch_id"),search=url.searchParams.get("search");
      const items=branch==="b"
        ? [{id:"worker",name:"Nhân viên Lan",role:"employee",active:true,version:1}].filter(a=>a.name.includes(search||""))
        : branch==="c"?[]:[{id:"owner",name:"Chủ thử",role:"owner",active:true,version:1,branch_name:"Cơ sở thử"}];
      body={items,total:items.length,page_size:30};
    }
    else if(p.startsWith("/admin/branches/")&&p.endsWith("/access"))body={items:[],total:0,catalog:[]};
    else if(p==="/admin/overview")body={accounts:[{role:"employee",total:1080,active:1000,inactive:80},{role:"owner",total:120,active:100,inactive:20}],generated_at:new Date().toISOString()};
    else if(p==="/admin/operations")body={database:{status:"ok"},generated_at:new Date().toISOString()};
    else if(p==="/admin/backups")body={provider:{configured:true},items:[]};
    else if(p==="/admin/attention"&&url.searchParams.get("contracts_only")==="true")body={branches:[{id:"b",name:"Cơ sở thử",organization:"Doanh nghiệp thử",contracts:2},{id:"c",name:"Cơ sở thứ hai",organization:"Doanh nghiệp khác",contracts:3},{id:"d",name:"Cơ sở khóa",organization:"Doanh nghiệp khác",contracts:1}]};
    else if(p==="/admin/analytics"){
      analyticsReads++;
      await new Promise(resolve=>setTimeout(resolve,350));
      if(fail){status=503;body={message:"Dữ liệu phân tích tạm gián đoạn."};}
      else {
        const mode=url.searchParams.get("mode"),anchor=url.searchParams.get("anchor"),year=Number(anchor.slice(0,4)),mo=Number(anchor.slice(5,7));
        const count=mode==="day"?24:mode==="month"?new Date(Date.UTC(year,mo,0)).getUTCDate():mode==="quarter"?3:12;
        const zero=year===2000,down=mode==="quarter",future=year>2026;
        const start=mode==="day"?`${anchor}T00:00:00+07:00`:mode==="quarter"?`${year}-${String(Math.floor((mo-1)/3)*3+1).padStart(2,"0")}-01T00:00:00+07:00`:mode==="year"?`${year}-01-01T00:00:00+07:00`:`${year}-${String(mo).padStart(2,"0")}-01T00:00:00+07:00`;
        const points=Array.from({length:count},(_,i)=>{const d=new Date(start);if(mode==="day")d.setUTCHours(d.getUTCHours()+i);else if(mode==="month")d.setUTCDate(d.getUTCDate()+i);else d.setUTCMonth(d.getUTCMonth()+i);const gross=zero||future?0:(i%5+1)*1800000;const reversed=zero||future?0:i%4===0?600000:0;return{at:d.toISOString(),observed:!future,gross,reversed,net:gross-reversed,count:gross?2:0};});
        const gross=points.reduce((s,p)=>s+p.gross,0),rev=points.reduce((s,p)=>s+p.reversed,0),net=gross-rev;
        body={mode,start,end_exclusive:`${year+1}-01-01T00:00:00+07:00`,cutoff:new Date().toISOString(),previous_start:`${year-1}-01-01T00:00:00+07:00`,previous_end_exclusive:`${year}-01-01T00:00:00+07:00`,generated_at:new Date().toISOString(),partial:false,future,grain:mode==="day"?"hour":mode==="month"?"day":"month",metrics:{gross:metric(gross,down?gross*2:Math.round(gross*.8)),reversed:metric(rev,rev),net:metric(net,down?net*2:Math.round(net*.8)),count:metric(zero?0:points.length*2,10)},accounts:{users:1200,employees:1080,owners:120,active:1100},points};
      }
    }
    await route.fulfill({status,json:body});
  });
  await page.goto(process.env.KHUB_ADMIN_URL || "http://localhost:5173/app",{waitUntil:"domcontentloaded",timeout:90000});
  await expect(page.getByRole("heading",{name:"Tổng quan",exact:true})).toBeVisible();
  try {
    await expect(page.getByRole("group",{name:/Biểu đồ tổng thu/})).toBeVisible({timeout:20000});
  } catch (error) {
    console.error({analyticsReads,errors});
    throw error;
  }
  await expect(page.locator("#admin-main > .aan-dashboard")).toHaveClass("aan-dashboard");
  await expect(page.locator(".ac-platform-kpis .ac-kpi")).toHaveCount(4);
  const cards=page.locator(".ac-platform-kpis");
  await expect(cards.locator(".ac-kpi-label")).toHaveText(["Tổng cơ sở","Cơ sở hoạt động","Cơ sở tạm khóa","Hợp đồng sắp hết hạn"]);
  for(const [label,value] of [["Tổng cơ sở","3"],["Cơ sở hoạt động","2"],["Cơ sở tạm khóa","1"]]){
    await expect(cards.getByRole("button",{name:new RegExp(label)}).locator(".aan-number")).toHaveAttribute("aria-label",value);
  }
  const contracts=cards.getByRole("button",{name:/Hợp đồng sắp hết hạn/});
  await expect(contracts.locator("strong")).toHaveText("6");
  await contracts.click();
  const dialog=page.getByRole("dialog",{name:"Hợp đồng sắp hết hạn"});
  await expect(dialog.getByRole("row")).toHaveCount(4);
  await expect(dialog.getByRole("row",{name:/Cơ sở thứ hai/})).toContainText("3");
  await expect(dialog.getByRole("row",{name:/Cơ sở thử/})).toContainText("2");
  await page.keyboard.press("Escape");
  await expect(dialog).toHaveCount(0);
  await cards.getByRole("button",{name:/Cơ sở tạm khóa/}).click();
  await expect(page.getByRole("combobox",{name:"Trạng thái",exact:true})).toHaveValue("inactive");
  await expect(page.getByRole("row",{name:/Cơ sở khóa/})).toBeVisible();
  await expect(page.getByRole("row",{name:/Cơ sở thứ hai/})).toHaveCount(0);
  if(width===390) await page.getByRole("button",{name:"Mở điều hướng"}).click();
  await page.getByRole("button",{name:"Tổng quan",exact:true}).click();
  await expect(page.getByRole("group",{name:/Biểu đồ tổng thu/})).toBeVisible();
  const layout=await page.evaluate(()=>({chart:document.querySelector(".aan-hero").getBoundingClientRect().top,kpis:document.querySelector(".ac-platform-kpis").getBoundingClientRect().top,cardHeight:document.querySelector(".ac-platform-kpis .ac-kpi").getBoundingClientRect().height}));
  expect(layout.chart).toBeLessThan(layout.kpis);
  expect(layout.cardHeight).toBeLessThan(120);
  await expect(page.getByRole("button",{name:"SePay",exact:true})).toHaveAttribute("aria-pressed","true");
  await expect(page.getByText("Tiền SePay đã nhận",{exact:true})).toBeVisible();
  await Promise.all([
    page.waitForRequest(request=>new URL(request.url()).searchParams.get("source")==="receipts"),
    page.getByRole("button",{name:"Sổ thu",exact:true}).click()
  ]);
  await expect(page.getByText("Thu nhập ròng",{exact:true})).toBeVisible();
  const chart=page.locator(".aan-svg");
  await chart.locator('[role="button"]').nth(1).focus();await page.keyboard.press("ArrowRight");
  await expect(chart.locator('[role="button"]').nth(2)).toBeFocused();
  await expect(page.locator(".aan-point")).toContainText("Ròng");
  await page.getByRole("button",{name:"Xem số liệu từng mốc",exact:true}).click();
  await expect(page.locator(".aan-detail-table")).toBeVisible();
  await page.getByRole("button",{name:"Ẩn số liệu từng mốc",exact:true}).click();
  await expect(page.locator(".aan-highlight .aan-delta")).toContainText("+25%");
  await expect(page.locator(".aan-card.blue .aan-number")).toHaveAttribute("aria-label","1.200");
  await expect(page.locator(".aan-card.violet .aan-number")).toHaveAttribute("aria-label","120");
  await page.getByRole("button",{name:"Quý",exact:true}).click();
  await expect(page.getByLabel("Quý phân tích",{exact:true})).toBeVisible();
  await expect(page.locator(".aan-highlight .aan-delta")).toContainText("-50%");
  await expect(page.locator(".aan-conclusion")).toContainText("Thu ròng giảm");
  await page.getByRole("button",{name:"Năm",exact:true}).click();
  await page.getByLabel("Năm phân tích",{exact:true}).selectOption("2000");
  await expect(page.locator(".aan-conclusion")).toContainText("Chưa có bút toán");
  await expect(page.locator(".aan-highlight .aan-delta")).toContainText("Chưa phát sinh");
  await page.getByLabel("Năm phân tích",{exact:true}).selectOption("2030");
  await expect(page.locator(".aan-conclusion")).toContainText("chưa bắt đầu");
  await page.getByRole("button",{name:"Ngày",exact:true}).click();
  await page.getByLabel("Ngày phân tích",{exact:true}).fill("2026-12-01");
  await expect(chart.locator('[role="button"]')).toHaveCount(24);
  await page.getByRole("button",{name:"Tháng",exact:true}).click();
  await page.getByLabel("Tháng phân tích",{exact:true}).fill("2026-12");
  await expect(chart.locator('[role="button"]')).toHaveCount(31);
  fail=true;await page.getByRole("button",{name:"Làm mới dữ liệu",exact:true}).click();
  await expect(page.getByRole("alert")).toContainText("tạm gián đoạn");
  fail=false;await page.getByRole("button",{name:"Thử lại",exact:true}).click();
  await expect(chart).toBeVisible();
  const autoUpdate = page.getByRole("button", {name:"Tự cập nhật"});
  await expect(autoUpdate).toHaveAttribute("aria-pressed", "true");
  await autoUpdate.click();
  await expect(autoUpdate).toHaveAttribute("aria-pressed", "false");
  await page.evaluate(()=>window.scrollTo(0,0));
  await page.screenshot({path:`${dir}/overview-${width}.png`,fullPage:false});
  expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);
  if(width===390) await page.getByRole("button",{name:"Mở điều hướng"}).click();
  const revenueGroup=page.getByRole("button",{name:"Thu nhập",exact:true});
  const operationsGroup=page.getByRole("button",{name:"Vận hành cơ sở",exact:true});
  const revenueItem=page.getByRole("button",{name:"Thu nhập phí dịch vụ",exact:true});
  await revenueGroup.click();
  await expect(revenueItem).toBeVisible();
  await operationsGroup.click();
  await expect(operationsGroup).toHaveAttribute("aria-expanded","true");
  await expect(revenueGroup).toHaveAttribute("aria-expanded","false");
  await expect(revenueItem).toBeHidden();
  await operationsGroup.press("Enter");
  await expect(page.locator(".ac-nav-toggle[aria-expanded=true]")).toHaveCount(0);
  await revenueGroup.click();
  await expect(operationsGroup).toHaveAttribute("aria-expanded","false");
  await page.getByRole("button",{name:"Xu hướng thu nhập và người dùng",exact:true}).click();
  const main=page.locator("#admin-main");
  await expect(main.locator("h1")).toHaveCount(1);
  await expect(main.getByRole("heading",{level:1,name:"Xu hướng thu nhập và người dùng"})).toBeVisible();
  await expect(main.locator(".aan-heading p, .aan-chart-heading p, .aan-chart-help")).toHaveCount(0);
  await expect(chart).toBeVisible();
  await page.screenshot({path:`${dir}/trends-${width}.png`,fullPage:false});
  if(width===390) await page.getByRole("button",{name:"Mở điều hướng"}).click();
  await page.getByRole("button",{name:"Tài khoản & bảo mật",exact:true}).click();
  await page.getByRole("button",{name:"Tài khoản & người dùng",exact:true}).click();
  await page.getByRole("button",{name:"Quản lý nhân viên",exact:true}).click();
  const team=page.getByRole("dialog",{name:/Nhân viên · Chủ thử/});
  await expect(team.getByRole("row",{name:/Nhân viên Lan/})).toBeVisible();
  await team.getByRole("textbox",{name:"Tìm nhân viên"}).fill("không có");
  await expect(team.getByText("Không có tài khoản nhân viên phù hợp.")).toBeVisible();
  await team.getByRole("combobox",{name:"Chọn cơ sở của chủ tài khoản"}).selectOption("c");
  await expect(team.getByRole("row",{name:/Nhân viên Lan/})).toHaveCount(0);
  await team.getByRole("button",{name:"Cấp / thu hồi quyền"}).click();
  await expect(team.getByRole("heading",{name:"Cấp quyền cho nhân viên"})).toBeVisible();
  await page.screenshot({path:`${dir}/owner-accounts-${width}.png`});
  expect(errors).toEqual([]);
  results.push({width,chartFirst:true,modes:"day/month/quarter/year",upDownPercent:true,zeroBase:true,future:true,keyboard:true,errorRetry:true,accountTotals:true,rootOverflow:false,analyticsReads,errors});
  await page.close();
 }
 await fs.writeFile(`${dir}/results.json`,JSON.stringify(results,null,2));console.log(JSON.stringify(results));
}finally{await browser.close();}
