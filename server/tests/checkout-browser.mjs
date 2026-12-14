import { cartFixture } from './cart-fixture.mjs';
import assert from 'node:assert/strict';
import { test, before, after } from 'node:test';
import { chromium } from 'playwright';
const base = process.env.UI_BASE_URL || 'http://127.0.0.1:5180';
const user = { id: '42', role: 'customer', name: 'Khách thử', email: 'customer@example.test' };
const product = { id: '1', name: 'Vòng thử', salePrice: 100000, currency: 'VND', stockQuantity: 2, cardPic: '/assets/page2/244-115-imgProductPhotograph.png' };
let browser;
before(async () => { browser = await chromium.launch({ headless: true, ...(process.env.CHROMIUM_PATH ? { executablePath: process.env.CHROMIUM_PATH } : {}) }); });
after(async () => { await browser?.close(); });
async function setup(t) {
  const page = await browser.newPage({ viewport: { width: 1280, height: 900 } });
  page.setDefaultTimeout(5000);
  const errors = []; page.on('pageerror', e => errors.push(e.message));
  t.after(async () => { await page.close(); assert.deepEqual(errors, []); });
  const state = { cart: cartFixture(user.id, [{ productId: '1', quantity: 1 }]), requests: [], loseResponse: false, changed: false, fee: 20000, stock: 2, noRegions: false };
  await page.route('**/api/**', async route => {
    const path = new URL(route.request().url()).pathname;
    if (path.startsWith('/api/cart')) return state.cart.handle(route, (state.user ?? user).id);
    let status = 200, data;
    if (path === '/api/auth/me') data = state.user ?? user;
    else if (path === '/api/account/profile') data = { ...(state.user ?? user), phone: null, addresses: [] };
    else if (path === '/api/products') data = [{ ...product, stockQuantity: state.stock }];
    else if (path === '/api/shipping-regions') data = state.noRegions ? [] : [{ id: 1, name: 'Nội thành', fee: state.fee }];
    else if (path === '/api/orders' && route.request().method() === 'POST') {
      state.requests.push(route.request().postDataJSON());
      if (!state.changed) state.cart.checkout(state.requests.at(-1));
      if (state.loseResponse) { state.loseResponse = false; state.stock = 0; return route.abort('failed'); }
      if (state.changed) { state.changed = false; state.fee = 30000; status = 409; data = { code: 'CHECKOUT_CHANGED', message: 'Giá hoặc phí giao hàng đã thay đổi.' }; }
      else { status = 201; data = { id: '100' }; }
    } else if (path === '/api/orders/100') data = { id: '100', number: 'LG-TEST', status: 'pending', recipient: user.name, phone: '0901234567', address: '123 Đường thử', ward: 'Phường thử', region: 'Nội thành', currency: 'VND', total: 120000, shipping: 20000, version: '0000000000000001', items: [{ name: product.name, quantity: 1, price: 100000, total: 100000 }], payments: [{ status: 'pending' }], history: [], invoice: { message: 'Phiếu nội bộ' } };
    else { status = 404; data = { message: 'Missing fixture' }; }
    await route.fulfill({ status, contentType: 'application/json', body: JSON.stringify(data) });
  });
  await page.goto(base + '/cart');
  await page.getByRole('checkbox', { name: 'Chọn Vòng thử' }).check();
  await page.getByRole('link', { name: 'Tiến hành đặt hàng' }).click();
  await page.getByRole('heading', { name: 'Hoàn tất đơn hàng.', exact: true }).waitFor();
  return { page, state };
}
async function fill(page) {
  await page.getByLabel('Số điện thoại', { exact: true }).fill('0901234567');
  await page.getByLabel('Khu vực giao hàng', { exact: true }).selectOption('1');
  await page.getByLabel('Phường/xã', { exact: true }).fill('Phường thử');
  await page.getByLabel('Số nhà, đường và địa chỉ chi tiết', { exact: true }).fill('123 Đường thử');
}
test('COD payload includes shipping information and displayed total', async t => {
  const { page, state } = await setup(t); await fill(page);
  await page.getByRole('button', { name: 'Xác nhận đặt hàng COD' }).click();
  await page.getByText('Đã tiếp nhận đơn hàng LG-TEST.', { exact: true }).waitFor();
  assert.equal(state.requests.length, 1);
  assert.equal(state.requests[0].customerId, user.id);
  assert.equal(state.requests[0].expectedTotal, 120000);
  assert.equal(state.requests[0].address, '123 Đường thử');
  assert.equal(state.requests[0].regionId, 1);
});
test('lost response survives reload and retries the exact request even if stock is now zero', async t => {
  const { page, state } = await setup(t); state.loseResponse = true; await fill(page);
  await page.getByRole('button', { name: 'Xác nhận đặt hàng COD' }).click();
  await page.getByRole('alert').filter({ hasText: 'Không thể kết nối' }).waitFor();
  state.user = { ...user, id: '43', name: 'Khách B' };
  await page.reload();
  await page.getByText('Giỏ hàng trống.', { exact: false }).waitFor();
  assert.equal(await page.getByRole('button', { name: 'Kiểm tra lại đơn vừa gửi' }).count(), 0);
  state.user = user;
  await page.reload();
  await page.getByRole('button', { name: 'Kiểm tra lại đơn vừa gửi', exact: true }).click();
  await page.getByText('Đã tiếp nhận đơn hàng LG-TEST.', { exact: true }).waitFor();
  assert.equal(state.requests.length, 2);
  assert.deepEqual(state.requests[1], state.requests[0]);
});
test('storage failure prevents sending an order and leaves submit usable', async t => {
  const { page, state } = await setup(t); await fill(page);
  await page.evaluate(() => { const set = Storage.prototype.setItem; Storage.prototype.setItem = function(key, value) { if (key === 'lg-checkout:42') throw new DOMException('Blocked', 'QuotaExceededError'); return set.call(this, key, value); }; });
  await page.getByRole('button', { name: 'Xác nhận đặt hàng COD' }).click();
  await page.getByRole('alert').filter({ hasText: 'Không thể lưu yêu cầu đặt hàng' }).waitFor();
  assert.equal(state.requests.length, 0);
  assert.equal(await page.getByRole('button', { name: 'Xác nhận đặt hàng COD' }).isEnabled(), true);
});
test('price or shipping change reloads totals and preserves the entered delivery address', async t => {
  const { page, state } = await setup(t); state.changed = true; await fill(page);
  await page.getByRole('button', { name: 'Xác nhận đặt hàng COD' }).click();
  await page.getByRole('alert').filter({ hasText: 'Giá hoặc phí' }).waitFor();
  await page.getByText('130.000', { exact: false }).waitFor();
  assert.equal(await page.getByLabel('Số nhà, đường và địa chỉ chi tiết', { exact: true }).inputValue(), '123 Đường thử');
  await page.getByRole('button', { name: 'Xác nhận đặt hàng COD' }).click();
  await page.getByText('Đã tiếp nhận đơn hàng LG-TEST.', { exact: true }).waitFor();
  assert.notEqual(state.requests[1].requestKey, state.requests[0].requestKey);
  assert.equal(state.requests[1].expectedTotal, 130000);
});
test('confirmed server success is shown even if clearing the local order intent fails', async t => {
  const { page, state } = await setup(t); await fill(page);
  await page.evaluate(() => { const remove = Storage.prototype.removeItem; Storage.prototype.removeItem = function(key) { if (key === 'lg-checkout:42') throw new DOMException('Blocked', 'QuotaExceededError'); return remove.call(this, key); }; });
  await page.getByRole('button', { name: 'Xác nhận đặt hàng COD' }).click();
  await page.getByText('Đã tiếp nhận đơn hàng LG-TEST.', { exact: true }).waitFor();
  assert.equal(state.requests.length, 1);
});
