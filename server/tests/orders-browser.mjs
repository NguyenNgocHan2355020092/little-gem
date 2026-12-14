import assert from 'node:assert/strict';
import { test, before, after } from 'node:test';
import { chromium } from 'playwright';
let browser;
const base = process.env.UI_BASE_URL || 'http://127.0.0.1:5180';
before(async () => { browser = await chromium.launch({ headless: true, ...(process.env.CHROMIUM_PATH ? { executablePath: process.env.CHROMIUM_PATH } : {}) }); });
after(async () => { await browser?.close(); });
async function setup(t, options = {}) {
  const page = await browser.newPage(); page.setDefaultTimeout(5000);
  const errors = []; page.on('pageerror', e => errors.push(e.message));
  t.after(async () => { await page.close(); assert.deepEqual(errors, []); });
  const state = { fail: false, empty: false, missing: false, conflict: false, loseResponse: false, requests: [], ...options };
  const order = { id: '100', number: 'LG-100', status: 'pending', paymentStatus: 'pending', recipient: 'Khách thử', phone: '0901234567', address: '123 Đường thử', ward: 'Phường thử', region: 'Nội thành', note: 'Gọi trước khi giao', createdAt: '2026-12-01T01:00:00Z', currency: 'VND', total: 120000, shipping: 20000, version: '0000000000000001', items: [{ name: 'Vòng lúc mua', material: 'Thạch anh', quantity: 1, price: 100000, total: 100000 }], payments: [{ status: 'pending' }], history: [{ toStatus: 'pending', at: '2026-12-01T01:00:00Z', actorName: 'Khách thử' }], invoice: { message: 'Phiếu nội bộ' }, ...options.order };
  await page.route('**/api/**', async route => {
    const path = new URL(route.request().url()).pathname;
    let status = 200, data;
    if (path === '/api/auth/me') data = { id: '42', role: state.role || 'customer', name: 'Khách thử' };
    else if (path === '/api/admin/orders' && state.role === 'seller') data = [order];
    else if (path.startsWith('/api/products/') && path.endsWith('/reviews')) {
      const { rating, comment, customerId } = route.request().postDataJSON();
      const item = order.items.find(i => i.productId === path.split('/')[3]);
      assert.equal(order.status, 'delivered');
      assert.equal(customerId, '42');
      Object.assign(item, { reviewed: true, rating, comment, reviewedAt: new Date().toISOString() });
      order.reviewedCount = order.items.filter(i => i.reviewed).length;
      status = 201; data = { saved: true };
    } else if (path === '/api/orders/100/status') {
      state.requests.push(route.request().postDataJSON());
      if (state.conflict) { state.conflict = false; order.status = 'shipped'; status = 409; data = { message: 'Đơn hàng đã thay đổi. Hãy tải lại.' }; }
      else {
        order.status = state.requests.at(-1).status;
        if (order.status === 'cancelled') order.payments[0].status = 'cancelled';
        order.history.push({ toStatus: order.status, at: '2026-12-02T01:00:00Z', reason: state.requests.at(-1).reason });
        if (state.loseResponse) { state.loseResponse = false; return route.abort('failed'); }
        return route.fulfill({ status: 204 });
      }
    } else if (state.fail) { status = 503; data = { message: 'Tạm thời không tải được đơn' }; }
    else if (path === '/api/orders') data = state.empty ? [] : [order];
    else if (path === '/api/orders/100' && !state.missing) data = order;
    else { status = 404; data = { message: 'Không tìm thấy đơn hàng.' }; }
    await route.fulfill({ status, contentType: 'application/json', body: JSON.stringify(data) });
  });
  return { page, state, order };
}
test('history list recovers after failure and distinguishes empty data', async t => {
  const { page, state } = await setup(t, { fail: true });
  await page.goto(base + '/orders');
  await page.getByRole('button', { name: 'Tải lại danh sách đơn' }).waitFor();
  assert.equal(await page.getByText('Chưa có đơn hàng.', { exact: true }).count(), 0);
  state.fail = false;
  await page.getByRole('button', { name: 'Tải lại danh sách đơn' }).click();
  await page.getByRole('link', { name: 'LG-100' }).waitFor();
  await page.getByText('Chưa thu', { exact: true }).waitFor();
  state.empty = true; await page.reload();
  await page.getByText('Chưa có đơn hàng.', { exact: true }).waitFor();
});
test('detail includes snapshot and shipping information, cancellation updates history', async t => {
  const { page, state } = await setup(t);
  await page.goto(base + '/orders/100');
  await page.getByText('Chất liệu: Thạch anh', { exact: true }).waitFor();
  await page.getByText('Ghi chú: Gọi trước khi giao', { exact: true }).waitFor();
  page.once('dialog', dialog => dialog.accept('Đổi nhu cầu'));
  await page.getByRole('button', { name: 'Hủy đơn', exact: true }).click();
  await page.getByText('COD: Đã hủy thu COD', { exact: true }).waitFor();
  assert.equal(await page.getByRole('button', { name: 'Hủy đơn', exact: true }).count(), 0);
  assert.deepEqual(state.requests, [{ status: 'cancelled', version: '0000000000000001', reason: 'Đổi nhu cầu' }]);
  await page.getByText('Đổi nhu cầu', { exact: false }).waitFor();
});
test('dismissed cancellation does not send a mutation', async t => {
  const { page, state } = await setup(t); await page.goto(base + '/orders/100');
  page.once('dialog', dialog => dialog.dismiss());
  await page.getByRole('button', { name: 'Hủy đơn', exact: true }).click();
  assert.equal(state.requests.length, 0);
});
test('stale cancellation refreshes shipped status and removes cancel action', async t => {
  const { page } = await setup(t, { conflict: true }); await page.goto(base + '/orders/100');
  page.once('dialog', dialog => dialog.accept('Hủy thử'));
  await page.getByRole('button', { name: 'Hủy đơn', exact: true }).click();
  await page.getByText('Đang giao', { exact: true }).waitFor();
  assert.equal(await page.getByRole('button', { name: 'Hủy đơn', exact: true }).count(), 0);
});
test('only dispatched orders offer receipt and each purchased product has its own review action', async t => {
  const image = '/assets/page2/244-115-imgProductPhotograph.png';
  const items = ['Vòng tay Kim Minh Hải', 'Dây chuyền Ngọc'].map((name, index) => ({
    name, productId: String(index + 1), reviewSlug: 'ngoc-' + index, image, material: 'Đá tự nhiên',
    quantity: 1, price: 50000, total: 50000, reviewed: false,
  }));
  const { page, order, state } = await setup(t, { order: {
    number: 'LG-d934a5c8-f665-403a-bc1b-11199a1c21aa', items, status: 'confirmed',
    itemCount: 2, reviewedCount: 0, subtotal: 100000,
    history: [
      { toStatus: 'pending', at: '2026-12-01T01:00:00Z', actorName: 'Khách thử' },
      { toStatus: 'confirmed', at: '2026-12-01T01:00:00Z', actorName: 'Hệ thống', reason: 'Tự động duyệt đơn COD.' },
    ],
  } });
  await page.goto(base + '/orders/100');
  const current = page.locator('.order-progress [aria-current=step]');
  await current.getByText('Đã duyệt').waitFor();
  const received = page.getByRole('button', { name: 'Đã nhận được hàng' });
  assert.equal(await received.count(), 0);
  order.status = 'shipped';
  order.history.push({ toStatus: 'shipped', at: '2026-12-01T04:00:00Z', actorName: 'Cửa hàng' });
  await page.evaluate(() => document.dispatchEvent(new Event('visibilitychange')));
  await received.waitFor();
  if (process.env.REVIEW_SHOTS) await page.screenshot({path: '/tmp/lg-order-tracking.png', fullPage: true});
  await page.setViewportSize({ width: 390, height: 844 });
  if (process.env.REVIEW_SHOTS) await page.screenshot({path: '/tmp/lg-order-mobile.png', fullPage: true});
  await received.click();
  await page.getByRole('heading', { name: 'Sản phẩm đã mua' }).waitFor();
  assert.equal(state.requests[0].status, 'delivered');
  assert.equal(order.payments[0].status, 'pending');
  assert.equal(await received.count(), 0);
  const write = page.getByRole('button', { name: 'Viết đánh giá' });
  assert.equal(await write.count(), 2);
  for (const amount of [1, 2]) {
    await write.first().click();
    await page.getByRole('radio', { name: '4 sao' }).check();
    await page.getByRole('button', { name: 'Gửi đánh giá' }).click();
    await page.getByText('Đã đánh giá ' + amount + '/2 sản phẩm', { exact: true }).waitFor();
    assert.equal(await write.count(), 2 - amount);
    await current.getByText(amount === 1 ? 'Đã nhận hàng' : 'Đã đánh giá').waitFor();
    if (amount === 1 && process.env.REVIEW_SHOTS) await page.screenshot({path: '/tmp/lg-receipt.png', fullPage: true});
  }
  await page.reload();
  await current.getByText('Đã đánh giá').waitFor();
  assert.equal(await page.getByRole('link', { name: 'Xem đánh giá' }).count(), 2);
  assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
  await page.getByRole('link', { name: 'Đơn hàng của tôi' }).first().click();
  await page.locator('.my-orders').getByText('Đã đánh giá', { exact: true }).waitFor();
});
test('the seller can prepare and dispatch an approved order and return to the admin list', async t => {
  const { page, state } = await setup(t, { role: 'seller', order: { status: 'confirmed' } });
  await page.goto(base + '/admin?tab=orders');
  await page.getByRole('link', { name: 'Xem chi tiết' }).click();
  for (const name of ['Bắt đầu chuẩn bị', 'Bàn giao vận chuyển']) {
    page.once('dialog', dialog => dialog.accept('Đã kiểm tra'));
    await page.getByRole('button', { name }).click();
  }
  await page.getByRole('button', { name: 'Xác nhận đã giao' }).waitFor();
  assert.deepEqual(state.requests.map(request => request.status), ['processing', 'shipped']);
  assert.equal(await page.getByRole('button', { name: 'Đã nhận được hàng' }).count(), 0);
  await page.getByRole('link', { name: 'Quản lý đơn hàng' }).click();
  await page.locator('.admin-orders').getByText('Đang giao', { exact: true }).waitFor();
});
test('a transient background refresh failure preserves a review draft', async t => {
  const { page, state } = await setup(t, { order: { status: 'delivered', items: [
    { name: 'Vòng ngọc', productId: '1', reviewSlug: 'ngoc', quantity: 1, price: 100000, total: 100000 },
  ] } });
  await page.goto(base + '/orders/100');
  await page.getByRole('button', { name: 'Viết đánh giá' }).click();
  const text = page.getByLabel('Bình luận');
  await text.fill('Đá đẹp, đúng màu.');
  state.fail = true;
  await page.evaluate(() => document.dispatchEvent(new Event('visibilitychange')));
  await page.getByText('Tạm thời không tải được đơn').waitFor();
  assert.equal(await text.inputValue(), 'Đá đẹp, đúng màu.');
  state.fail = false;
  await page.evaluate(() => document.dispatchEvent(new Event('visibilitychange')));
  await page.getByText('Tạm thời không tải được đơn').waitFor({ state: 'detached' });
  assert.equal(await text.inputValue(), 'Đá đẹp, đúng màu.');
});
test('lost cancellation response refreshes the accepted result', async t => {
  const { page, state } = await setup(t, { loseResponse: true }); await page.goto(base + '/orders/100');
  page.once('dialog', dialog => dialog.accept('Hủy thử'));
  await page.getByRole('button', { name: 'Hủy đơn', exact: true }).click();
  await page.getByText('COD: Đã hủy thu COD', { exact: true }).waitFor();
  assert.equal(state.requests.length, 1);
});
test('missing or failed detail can retry without showing stale order', async t => {
  const { page, state } = await setup(t, { missing: true }); await page.goto(base + '/orders/100');
  await page.getByText('Không tìm thấy đơn hàng.', { exact: true }).waitFor();
  assert.equal(await page.getByRole('button', { name: 'Hủy đơn', exact: true }).count(), 0);
  state.missing = false; await page.getByRole('button', { name: 'Tải lại đơn hàng', exact: true }).click();
  await page.getByRole('heading', { name: 'Đơn hàng LG-100' }).waitFor();
  assert.equal(await page.getByText('Không tìm thấy đơn hàng.', { exact: true }).count(), 0);
});
for (const status of ['shipped', 'delivered', 'cancelled']) test(`cannot cancel ${status} order`, async t => {
  const { page } = await setup(t, { order: { status } }); await page.goto(base + '/orders/100');
  await page.getByRole('heading', { name: 'Đơn hàng LG-100' }).waitFor();
  assert.equal(await page.getByRole('button', { name: 'Hủy đơn', exact: true }).count(), 0);
});
