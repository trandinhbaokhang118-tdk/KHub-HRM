import { chromium, webkit, expect } from "../frontend/node_modules/@playwright/test/index.mjs";
const base = process.argv[2] || "http://127.0.0.1:5173";
for (const width of [390, 1440]) {
  const browser = width === 390 ? await webkit.launch() : await chromium.launch({channel:"msedge"});
  try {
    for (const role of ["owner","employee"]) {
      const owner = role === "owner";
      const page = await browser.newPage({viewport:{width,height:844},locale:"vi-VN",timezoneId:"America/New_York",isMobile:width===390,hasTouch:width===390,serviceWorkers:"block"});
      const errors=[], writes=[];
      page.on("pageerror", e=>{errors.push(e.message);console.error(e.message)});
      const branch={id:"b",name:"KHub",active:true,wifi_configured:true};
      const day="2025-01-31";
      const employee={id:"e",name:"Nhân viên A",code:"A",seconds:0,days:[{day,seconds:0,records:[],shifts:[]}]};
      await page.route("**/api/**", route=>{
        const req=route.request(),path=new URL(req.url()).pathname.replace("/api/v1","");
        if (req.method()==="POST" && ["/attendance-calendar","/attendance/corrections"].includes(path)) {
          const input=req.postDataJSON(); writes.push(input);
          return route.fulfill({status:201,json:{...input,id:"test",status:"pending"}});
        }
        const data={
          "/auth/refresh":{access_token:"fixture"},
          "/me":{id:"user",role,employee_id:owner?null:"e",name:"Demo",can_manage_branch:owner,branch},
          "/branches":[branch],"/periods":[], "/notifications":[],
          "/attendance-calendar":{items:[employee],total:1,week:"2025-01-27"},
          "/attendance/corrections":{items:[],total:0},
          "/attendance/work":{seconds:0,days:[]}
        }[path];
        return route.fulfill({status:data?200:404,json:data??{}});
      });
      await page.goto(base+(owner?"/attendance":"/attendance?tab=requests&create=1"),{waitUntil:"domcontentloaded"});
      if(owner) await page.locator(".weekly-add-work").first().click();
      const dialog=page.getByRole("dialog");
      await expect(dialog).toBeVisible({timeout:20000});
      const start=owner?"Giờ bắt đầu *":"Bắt đầu làm thực tế",end=owner?"Giờ kết thúc *":"Kết thúc làm thực tế";
      const field=label=>dialog.getByLabel(label,{exact:true});
      if(!owner)await field("Ngày · "+start).fill(day);
      await field(start).pressSequentially("0531");
      await field(end).fill("05:49");
      await expect(dialog.getByText(/18 phút/)).toBeVisible();
      if(!owner)await expect(field("Ngày · "+end)).toHaveValue(day);
      if(owner){
        const next=dialog.getByRole("checkbox",{name:"Kết thúc vào ngày hôm sau"});
        await next.check();
        await expect(dialog.getByText(/vượt 24 giờ/)).toBeVisible();
        await next.uncheck();
      }
      await field("AM/PM · "+end).selectOption("PM");
      await expect(dialog.getByText(/12 giờ 18 phút/)).toBeVisible();
      await field("AM/PM · "+end).selectOption("AM");
      expect(await dialog.evaluate(el=>el.scrollWidth<=el.clientWidth+1)).toBe(true);
      await dialog.getByLabel(owner?"Ghi chú / căn cứ kiểm tra":"Lý do và căn cứ kiểm tra").fill("Quên chấm công đầu ca");
      await dialog.getByRole("button",{name:owner?"Thêm công":"Gửi yêu cầu kiểm tra",exact:true}).click();
      await expect.poll(()=>writes.length).toBe(1);
      expect(writes[0].start_at).toBe(day+"T05:31:00+07:00");
      expect(writes[0].end_at).toBe(day+"T05:49:00+07:00");
      expect(errors).toEqual([]);
      console.log(width, role, "PASS 05:31–05:49 AM");
      await page.close();
    }
  }finally{await browser.close()}
}
