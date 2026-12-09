import assert from "node:assert/strict";
import fs from "node:fs/promises";
import { chromium } from "playwright";
const browser = await chromium.launch({headless:true,args:["--no-sandbox"]});
const page = await browser.newPage({viewport:{width:1728,height:1117}});
const base = process.env.UI_BASE_URL || "http://127.0.0.1:5173";
const dir = "qa/product-flow/admin-design";
await fs.mkdir(dir,{recursive:true});
let signedIn=false, fail=true;
const owner={id:"1",name:"Chủ cửa hàng",email:"owner@example.test",role:"owner"};
await page.route("**/api/**",async route=>{
  const path=new URL(route.request().url()).pathname;
  if(path==="/api/auth/me")return route.fulfill({status:signedIn?200:401,json:signedIn?owner:{message:"Vui lòng đăng nhập."}});
  if(path==="/api/auth/login") {
    if(fail)return route.fulfill({status:500,body:"",contentType:"text/plain"});
    signedIn=true;return route.fulfill({json:owner});
  }
  if(fail)return route.fulfill({status:503,json:{message:"Máy chủ tạm thời không sẵn sàng."}});
  return route.fulfill({json:path==="/api/admin/statistics"?{sales:[],stock:[]}:[]});
});
async function shot(name){await page.evaluate(()=>document.fonts.ready);await page.screenshot({path:`${dir}/${name}.png`,fullPage:true});}
try {
  // The SQL browser suite has closed Express. Exercise Vite's real offline proxy response.
  const unavailable = await page.request.get(base + "/api/auth/me");
  assert.equal(unavailable.status(), 503);
  assert.equal((await unavailable.json()).code, "API_UNAVAILABLE");
  await page.goto(base+"/login");
  await page.getByLabel("Email",{exact:true}).fill(owner.email);
  await page.getByLabel("Mật khẩu (ít nhất 12 ký tự)",{exact:true}).fill("Integration!12345");
  await page.getByRole("button",{name:"Hiện mật khẩu",exact:true}).click();
  assert.equal(await page.locator('input[name="password"]').getAttribute("type"),"text");
  await page.getByRole("button",{name:"Ẩn mật khẩu",exact:true}).click();
  await page.getByRole("button",{name:"Đăng nhập",exact:true}).click();
  await page.getByRole("alert").filter({hasText:"Máy chủ tạm thời"}).waitFor();
  await shot("login-error");
  assert.equal(await page.locator('input[name="email"]').inputValue(),owner.email);
  fail=false;
  await page.getByRole("button",{name:"Đăng nhập",exact:true}).click();
  await page.getByRole("heading",{name:"Quản trị Little Gem"}).waitFor();
  await shot("admin-products");
  for(const tab of ["Tài khoản","Phí giao hàng","Thống kê","Đơn hàng"]) {
    fail=true;await page.getByRole("button",{name:tab,exact:true}).click();
    await page.getByRole("alert").filter({hasText:"Máy chủ tạm thời"}).waitFor();
    fail=false;await page.getByRole("button",{name:"Thử lại",exact:true}).click();
    await page.getByRole("status").filter({hasText:"Chưa có dữ liệu"}).waitFor();
  }
  await page.getByRole("button",{name:"Hóa đơn điện tử",exact:true}).click();await shot("admin-invoices");
  for(const img of await page.locator('.paper-roller, .admin-identity img').all())assert(await img.evaluate(i=>i.complete&&i.naturalWidth>0));
  await page.setViewportSize({width:390,height:844});await shot("admin-mobile");
  assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
  signedIn=false;await page.goto(base+"/login");await page.getByLabel("Email",{exact:true}).waitFor();await shot("login-mobile");
  assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
  console.log("PASS admin design, login fallback, password visibility and admin retries");
} catch(error) {
  await shot("failure");
  console.error((await page.locator("body").innerText()).slice(0,4000));
  throw error;
} finally {await browser.close();}
