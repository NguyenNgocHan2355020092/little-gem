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
    if (path === '/api/auth/me') data = { id: '42', role: 'customer', name: 'Khách thử' };
    else if (path === '/api/orders/100/status') {
      state.requests.push(route.request().postDataJSON());
      if (state.conflict) { state.conflict = false; order.status = 'shipped'; status = 409; data = { message: 'Đơn hàng đã thay đổi. Hãy tải lại.' }; }
      else {
        order.status = 'cancelled'; order.payments[0].status = 'cancelled';
        order.history.push({ toStatus: 'cancelled', at: '2026-12-02T01:00:00Z', reason: state.requests.at(-1).reason });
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
  await page.getByText('Đã giao cho đơn vị vận chuyển', { exact: true }).waitFor();
  assert.equal(await page.getByRole('button', { name: 'Hủy đơn', exact: true }).count(), 0);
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
