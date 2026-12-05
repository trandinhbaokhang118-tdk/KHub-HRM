// Requires the valid source/target pair chosen from the explicit demo fixture.
await page.setViewportSize({width:1440,height:1000});
await page.getByRole('link',{name:'Lịch của tôi',exact:true}).click();
await expect(page.getByRole('heading',{name:'Một tuần của bạn.',exact:true})).toBeVisible();
const auth=await context.request.post(config.url+'/api/v1/auth/login',{data:{login:config.login,password:config.password},headers:{'X-Privacy-Acknowledgement':'2026-12-05.1'}});
if(!auth.ok())throw new Error('Fixture auth failed '+auth.status());
const headers={Authorization:'Bearer '+(await auth.json()).access_token};
const own=await (await context.request.get(config.url+'/api/v1/me/schedule',{headers})).json();
const index=own.findIndex(x=>x.assignment_id===config.swap.source);
if(index<0)throw new Error('Source assignment unavailable');
await page.getByRole('button',{name:'Đề xuất đổi ca',exact:true}).nth(index).click();
await page.getByRole('combobox',{name:'Ca muốn đổi',exact:true}).selectOption(config.swap.target);
await page.getByLabel('Lý do',{exact:true}).fill('Kiểm thử E2E đổi ca với đồng nghiệp.');
await page.getByRole('button',{name:'Gửi yêu cầu đổi ca',exact:true}).click();
await expect(page.getByRole('dialog')).not.toBeVisible();
await page.getByRole('link',{name:'Đổi ca',exact:true}).click();
await expect(page.getByText('Chờ người nhận',{exact:true})).toBeVisible();
return {checks:['employee creates swap from own published assignment','recipient pending state'],url:page.url()};
