import { cartFixture } from './cart-fixture.mjs';
// Browser contract tests use explicit API fixtures. SQL behavior is tested separately.
import assert from 'node:assert/strict';
import { chromium } from 'playwright';
const browser=await chromium.launch({headless:true,...(process.env.CHROMIUM_PATH?{executablePath:process.env.CHROMIUM_PATH}:{}),args:['--no-sandbox']});
const page=await browser.newPage({viewport:{width:1440,height:1000}});
const errors=[];page.on('pageerror',e=>errors.push(e.message));
const owner={id:'1',name:'Chủ cửa hàng',email:'owner@example.test',role:'owner'};
const image='/assets/page2/244-115-imgProductPhotograph.png';
const product={id:'10',slug:'vong-thu',name:'Vòng thử nghiệm',phoneticName:'shuǐ',mainPic:image,cardPic:image,background:image,material:'Đá tự nhiên',category:'bracelet',collections:['bestSelling','justArrived'],salePrice:150000,originalPrice:200000,currency:'VND',stockQuantity:5,inStock:true,menh:{label:'shuǐ',color:'#4360ab'},story:[{body:'Câu chuyện sản phẩm thử nghiệm.'}],detailPictures:[image]};
const cart=cartFixture(owner.id);
let signedIn=true;let submitted;
await page.route('**/api/**',async route=>{
 const url=new URL(route.request().url());const path=url.pathname;let data={};let status=200;
 if(path.startsWith('/api/cart'))return cart.handle(route,signedIn&&owner.id,product.stockQuantity);
 if(path==='/api/auth/me'){data=signedIn?owner:{message:'Vui lòng đăng nhập.'};status=signedIn?200:401;}
 else if(path==='/api/auth/login'){signedIn=true;data=owner;}
 else if(path==='/api/account/profile'){data=signedIn?{...owner,addresses:[]}:{message:'Đăng nhập'};status=signedIn?200:401;}
 else if(path==='/api/products')data=[product];
 else if(path==='/api/products/vong-thu')data=product;
 else if(path==='/api/admin/products')data=[{...product,code:'SKU-10',listPrice:200000,status:'active',version:'0000000000000001'}];
 else if(path==='/api/admin/audit')data=[{id:'2',actor:{name:'Nhân viên đã nghỉ',deleted:true,label:'Tài khoản đã xóa'},action:'stock.adjust',entityId:'10',details:'5: Nhập hàng',createdAt:'2026-12-09T00:00:00Z'}];
 else if(path==='/api/admin/accounts')data=[{...owner,active:true},{id:'2',name:'Nhân viên đã nghỉ',email:'staff@example.test',role:'seller',active:false,deletedAt:'2026-12-09T00:00:00Z'}];
 else if(path==='/api/shipping-regions')data=[{id:1,name:'Khu vực thử nghiệm',fee:30000}];
 else if(path==='/api/orders'&&route.request().method()==='POST'){submitted=route.request().postDataJSON();cart.checkout(submitted);data={id:'100'};status=201;}
 else if(path==='/api/orders/100')data={id:'100',number:'LG-TEST',status:'pending',recipient:'Khách thử',phone:'0901234567',address:'123 Đường A',ward:'Phường A',region:'Khu vực thử nghiệm',shipping:30000,total:330000,currency:'VND',version:'0000000000000001',items:[{name:product.name,quantity:2,price:150000,total:300000}],payments:[{status:'pending'}],history:[],invoice:{message:'Phiếu đơn hàng này không phải hóa đơn điện tử.'}};
 else {status=404;data={message:'Missing test fixture: '+path};}
 await route.fulfill({status,contentType:'application/json',body:JSON.stringify(data)});
});
const base=process.env.UI_BASE_URL||'http://127.0.0.1:5173';
try{
 await page.goto(base+'/admin');await page.getByRole('button',{name:'Lịch sử thao tác',exact:true}).click();await page.getByText('Nhân viên đã nghỉ',{exact:false}).waitFor();assert.equal(await page.locator('.deleted').textContent(),'Tài khoản đã xóa');
 await page.getByRole('button',{name:'Tài khoản',exact:true}).click();await page.getByText('staff@example.test',{exact:false}).waitFor();assert.equal(await page.locator('tr').filter({hasText:'staff@example.test'}).getByRole('button').count(),0);
 await page.getByRole('button',{name:'Hóa đơn điện tử',exact:true}).click();assert.equal(await page.getByRole('button',{name:'Phát hành hóa đơn điện tử'}).isDisabled(),true);
 await page.screenshot({path:'/tmp/little-gem-admin.png',fullPage:true});
 await page.goto(base+'/products/vong-thu');await page.getByText('Vòng thử nghiệm',{exact:true}).first().waitFor();assert((await page.locator('.page2-product-summary').textContent()).includes('150.000'));await page.getByRole('button',{name:'Thêm vào giỏ',exact:true}).click();
 await page.getByText('Đã thêm vào giỏ',{exact:true}).waitFor();
 await page.goto(base+'/cart');await page.getByRole('spinbutton').fill('2');await page.getByRole('checkbox',{name:'Chọn Vòng thử nghiệm'}).check();await page.getByRole('link',{name:'Tiến hành đặt hàng'}).click();await page.getByLabel('Người nhận').fill('Khách thử');await page.getByLabel('Số điện thoại').fill('0901234567');await page.getByLabel('Khu vực giao hàng').selectOption('1');await page.getByLabel('Phường/xã').fill('Phường A');await page.getByLabel('Số nhà, đường và địa chỉ chi tiết').fill('123 Đường A');await page.getByRole('button',{name:'Xác nhận đặt hàng COD'}).click();await page.getByRole('link',{name:'Xem chi tiết đơn hàng'}).click();await page.getByRole('heading',{name:'Đơn hàng LG-TEST'}).waitFor();assert.equal(submitted.expectedTotal,330000);assert.equal(submitted.items[0].quantity,2);assert.equal(submitted.regionId,1);assert(submitted.requestKey);
 signedIn=false;await page.goto(base+'/admin');await page.getByRole('link',{name:'Đăng nhập để quản trị'}).waitFor();await page.goto(base+'/login');await page.getByLabel('Email',{exact:true}).fill(owner.email);await page.getByLabel('Mật khẩu (ít nhất 12 ký tự)').fill('Testing!123456');await page.getByRole('button',{name:'Đăng nhập',exact:true}).click();await page.getByRole('heading',{name:'Quản trị Little Gem'}).waitFor();
 await page.setViewportSize({width:390,height:844});await page.screenshot({path:'/tmp/little-gem-admin-mobile.png',fullPage:true});assert.equal(errors.length,0,errors.join('\n'));
 console.log('PASS: browser fixtures — deleted account label, removed account controls, invoice disabled, product VND, cart/COD totals, login and admin guard.');
}finally{await browser.close();}
