import assert from 'node:assert/strict';
import { chromium } from 'playwright';
const browser = await chromium.launch({ executablePath: '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome' });
try {
 const page = await browser.newPage({viewport:{width:1280,height:900}});
 const image='/assets/page2/244-115-imgProductPhotograph.png';
 const products=[['1','bracelet','thuy'],['2','bracelet','thuy'],['3','necklace','thuy'],['4','bracelet','hoa']].map(([id,category,elementCode])=>({id,slug:'vong-'+id,name:'Vòng '+id,category,elementCode,cardPic:image,mainPic:image,background:image,material:'Đá',salePrice:100000,stockQuantity:5,currency:'VND',menh:{label:'Thủy'},story:[],detailPictures:[],collections:[]}));
 let row={...products[0],code:'SP1',listPrice:100000,status:'active',version:'0000000000000001'};let payload;
 await page.route('**/api/**',async route=>{
 const url=new URL(route.request().url());let data={};
 if(url.pathname==='/api/auth/me')data={id:'1',role:'seller',name:'Nhân viên'};
 else if(url.pathname==='/api/admin/products')data=[row];
 else if(url.pathname.endsWith('/stock')){payload=route.request().postDataJSON();row={...row,stockQuantity:row.stockQuantity+payload.delta};data={quantity:row.stockQuantity};}
 else if(url.pathname==='/api/products')data=products.filter(p=>(!url.searchParams.get('category')||p.category===url.searchParams.get('category'))&&(!url.searchParams.get('element')||p.elementCode===url.searchParams.get('element')));
 else if(url.pathname==='/api/products/vong-1')data=products[0];
 await route.fulfill({json:data});
 });
 await page.goto('http://127.0.0.1:5182/admin');
 await page.locator('.admin-product-thumbnail').waitFor();
 assert.equal(await page.getByRole('link',{name:'Giỏ hàng',exact:true}).count(),0);
 await page.getByRole('button',{name:'Điều chỉnh kho',exact:true}).click();
 await page.getByLabel('Số lượng tồn kho mới').fill('12');await page.getByLabel('Lý do điều chỉnh').fill('Nhập thêm hàng');
 await page.getByRole('button',{name:'Cập nhật tồn kho',exact:true}).click();
 await page.getByText('Đã cập nhật số lượng tồn kho.',{exact:true}).waitFor();assert.equal(payload.delta,7);assert.equal(row.stockQuantity,12);
 await page.reload();await page.getByRole('cell',{name:'12',exact:true}).waitFor();
 await page.goto('http://127.0.0.1:5182/products/vong-1');
 await page.getByRole('button',{name:'Mở danh sách sản phẩm',exact:true}).click();
 await page.getByRole('button',{name:'Vòng 2',exact:true}).waitFor();
 assert.equal(await page.locator('.page2-mini-product').count(),1);
 await page.getByRole('button',{name:'Xem ở phần chính',exact:true}).click();
 await page.waitForURL('**/collections/bracelet?element=thuy&exclude=1');
 await page.locator('.page2-product-card').waitFor();assert.equal(await page.locator('.page2-product-card').count(),1);
 assert.match(await page.locator('.page2-product-card').innerText(),/Vòng 2/);
 console.log('PASS: admin thumbnail, stock update and reload, filtered recommendations and destination');
}finally{await browser.close();}
