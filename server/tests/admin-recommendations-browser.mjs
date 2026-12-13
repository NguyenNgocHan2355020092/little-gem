import assert from 'node:assert/strict';
import { chromium } from 'playwright';
const base = process.env.UI_BASE_URL || 'http://127.0.0.1:5180';
const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH || '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome' });
try {
 const page = await browser.newPage({viewport:{width:1280,height:900}});
 const image='/assets/page2/244-115-imgProductPhotograph.png';
 const products = [
   ['1', 'bracelet', 'thuy', 'Ngọc trai và gỗ hương'],
   ['2', 'bracelet', 'thuy', 'Đá'],
   ['3', 'necklace', 'thuy', 'Bạc'],
   ['4', 'bracelet', 'hoa', 'Ruby'],
   ['5', 'earrings', 'kim', 'Ngọc Hoà điền và gỗ mộc'],
   ['6', 'necklace', 'tho', 'Ngọc và bạc'],
 ].map(([id, category, elementCode, material]) => ({
   id, slug: 'vong-' + id, name: 'Vòng ' + id, category, elementCode, material,
   cardPic: image, mainPic: image, background: image, salePrice: 100000, stockQuantity: 5,
   currency: 'VND', menh: { label: { thuy: 'Thủy', hoa: 'Hỏa', kim: 'Kim', tho: 'Thổ' }[elementCode] },
   story: [], detailPictures: [], collections: [],
 }));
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
 await page.goto(base + '/admin');
 await page.locator('.admin-product-thumbnail').waitFor();
 assert.equal(await page.getByRole('link',{name:'Giỏ hàng',exact:true}).count(),0);
 await page.getByRole('button',{name:'Điều chỉnh kho',exact:true}).click();
 await page.getByLabel('Số lượng tồn kho mới').fill('12');await page.getByLabel('Lý do điều chỉnh').fill('Nhập thêm hàng');
 await page.getByRole('button',{name:'Cập nhật tồn kho',exact:true}).click();
 await page.getByText('Đã cập nhật số lượng tồn kho.',{exact:true}).waitFor();assert.equal(payload.delta,7);assert.equal(row.stockQuantity,12);
 await page.reload();await page.getByRole('cell',{name:'12',exact:true}).waitFor();
 await page.goto(base + '/products/vong-1');
 await page.getByRole('button',{name:'Mở danh sách sản phẩm',exact:true}).click();
 await page.getByRole('button',{name:'Vòng 2',exact:true}).waitFor();
 const labels = await page.locator('.page2-mini-product').evaluateAll(items => items.map(item => item.getAttribute('aria-label')));
 assert.deepEqual(labels, ['Vòng 2', 'Vòng 3', 'Vòng 4', 'Vòng 5']);
 await page.getByRole('button',{name:'Xem ở phần chính',exact:true}).click();
 await page.waitForURL('**/recommendations?from=vong-1');
 const cards = page.locator('.page2-product-card');
 const ids = () => cards.evaluateAll(items => items.map(item => item.dataset.productId));
 await cards.first().waitFor();
 assert.deepEqual(await ids(), ['2', '3', '4', '5']);
 await page.getByLabel('Mệnh', { exact: true }).selectOption('kim');
 await page.waitForURL('**/recommendations?from=vong-1&element=kim');
 await page.reload();
 await cards.first().waitFor();
 assert.deepEqual(await ids(), ['5']);
 await page.getByLabel('Mệnh', { exact: true }).selectOption('');
 await cards.nth(3).waitFor();
 assert.deepEqual(await ids(), ['2', '3', '4', '5']);
 console.log('PASS: admin thumbnail, stock update and reload, filtered recommendations and destination');
}finally{await browser.close();}
