// Catalog UI contract tests; no writes to the shop database.
import assert from 'node:assert/strict';
import { test, before, after } from 'node:test';
import { chromium } from 'playwright';
const base = process.env.UI_BASE_URL || 'http://127.0.0.1:5180';
const image = '/assets/page2/244-115-imgProductPhotograph.png';
const products = Array.from({ length: 15 }, (_, index) => ({
  id: String(index + 1), slug: `vong-${index + 1}`, name: `Vòng thử ${index + 1}`,
  mainPic: image, cardPic: image, background: image, material: 'Đá tự nhiên',
  category: 'bracelet', elementCode: index === 14 ? 'kim' : 'thuy',
  collections: index === 14 ? ['justArrived'] : ['bestSelling'],
  salePrice: 150000, originalPrice: 200000, currency: 'VND', stockQuantity: index === 14 ? 0 : 3,
  menh: { label: index === 14 ? 'jīn' : 'shuǐ', color: '#4360ab' },
  story: [{ heading: 'Chất liệu và chế tác', body: 'Vòng đá được chế tác thủ công.' }], detailPictures: [image],
}));
let browser;
before(async () => {
  browser = await chromium.launch({ headless: true, ...(process.env.CHROMIUM_PATH ? { executablePath: process.env.CHROMIUM_PATH } : {}) });
});
after(async () => { await browser?.close(); });
async function setup(t) {
  const page = await browser.newPage({ viewport: { width: 1440, height: 1000 } });
  page.setDefaultTimeout(5000);
  const errors = [];
  page.on('pageerror', error => errors.push(error.message));
  t.after(async () => { await page.close(); assert.deepEqual(errors, []); });
  const state = { failList: false, failDetail: false, delay: 0, queries: [], longDetail: false, empty: false };
  await page.route('**/api/**', async route => {
    const url = new URL(route.request().url());
    let status = 200, data;
    if (url.pathname === '/api/products') {
      state.queries.push(url.searchParams);
      if (state.delay) await new Promise(resolve => setTimeout(resolve, state.delay));
      status = state.failList ? 503 : 200;
      data = state.failList ? { message: 'Service unavailable' } : (state.empty ? [] : products).filter(product =>
        (!url.searchParams.get('category') || product.category === url.searchParams.get('category')) &&
        (!url.searchParams.get('collection') || product.collections.includes(url.searchParams.get('collection'))) &&
        (!url.searchParams.get('element') || product.elementCode === url.searchParams.get('element')));
    } else if (url.pathname.startsWith('/api/products/')) {
      data = products.find(product => url.pathname === '/api/products/' + product.slug);
      if (data && state.longDetail) data = { ...data, name: 'Vòng tay đá tự nhiên chế tác thủ công '.repeat(5), material: 'Đá tự nhiên '.repeat(20) };
      status = state.failDetail ? 503 : data ? 200 : 404;
      if (status !== 200) data = { message: 'Unavailable' };
    } else { status = 401; data = { message: 'Vui lòng đăng nhập.' }; }
    await route.fulfill({ status, contentType: 'application/json', body: JSON.stringify(data) });
  });
  return { page, state };
}
test('list pagination, element filtering, URL restore and category switching', async t => {
  const { page, state } = await setup(t);
  await page.goto(base + '/collections/bracelet');
  await page.locator('.page2-product-card').first().waitFor();
  assert.equal(await page.locator('.page2-product-card').count(), 12);
  await page.getByRole('button', { name: 'Xem thêm', exact: true }).click();
  assert.equal(await page.locator('.page2-product-card').count(), 15);
  await page.getByLabel('Mệnh', { exact: true }).selectOption('kim');
  await page.waitForURL('**/collections/bracelet?element=kim');
  await page.getByRole('link', { name: 'Vòng thử 15', exact: true }).first().waitFor();
  assert.equal(await page.locator('.page2-product-card').count(), 1);
  assert.equal(state.queries.at(-1).get('element'), 'kim');
  await page.reload();
  await page.locator('.page2-product-card').first().waitFor();
  assert.equal(await page.getByLabel('Mệnh', { exact: true }).inputValue(), 'kim');
  await page.getByLabel('Mệnh', { exact: true }).selectOption('');
  await page.locator('.page2-product-card').nth(11).waitFor();
  assert.equal(await page.locator('.page2-product-card').count(), 12);
  await page.getByRole('button', { name: 'Vòng tay', exact: true }).click();
  await page.getByRole('option', { name: 'Dây chuyền', exact: true }).click();
  await page.getByText('Không có sản phẩm phù hợp với bộ lọc.').waitFor();
  assert.equal(state.queries.at(-1).get('category'), 'necklace');
});
test('collection filter can combine with element and browser back restores it', async t => {
  const { page } = await setup(t);
  await page.goto(base + '/collections/featured?collection=justArrived&element=kim');
  await page.getByRole('link', { name: 'Vòng thử 15', exact: true }).first().waitFor();
  assert.equal(await page.locator('.page2-product-card').count(), 1);
  await page.getByLabel('Mệnh', { exact: true }).selectOption('thuy');
  await page.getByText('Không có sản phẩm phù hợp với bộ lọc.').waitFor();
  await page.goBack();
  await page.getByRole('link', { name: 'Vòng thử 15', exact: true }).first().waitFor();
  assert.equal(await page.getByLabel('Mệnh', { exact: true }).inputValue(), 'kim');
});
test('list shows loading and recoverable failure', async t => {
  const { page, state } = await setup(t);
  state.delay = 700; state.failList = true;
  await page.goto(base + '/collections/bracelet');
  await page.getByText('Đang tải sản phẩm…', { exact: true }).waitFor();
  await page.getByText('Không thể tải sản phẩm. Vui lòng thử lại.').waitFor();
  state.failList = false; state.delay = 0;
  await page.getByRole('button', { name: 'Thử lại', exact: true }).click();
  await page.locator('.page2-product-card').first().waitFor();
});
test('detail includes stock, content, gallery and real mini list without env override', async t => {
  const { page } = await setup(t);
  await page.goto(base + '/collections/bracelet');
  await page.getByRole('link', { name: 'Vòng thử 1', exact: true }).first().click();
  await page.getByText('Còn 3 sản phẩm', { exact: true }).waitFor();
  assert.match(await page.locator('.page2-product-summary').innerText(), /Đá tự nhiên/);
  assert.match(await page.locator('.page2-product-summary').innerText(), /150\.000/);
  await page.getByText('Vòng đá được chế tác thủ công.', { exact: true }).waitFor();
  await page.getByRole('button', { name: 'Xem ảnh sản phẩm 1 toàn màn hình' }).click();
  assert.equal(await page.getByRole('dialog').isVisible(), true);
  await page.keyboard.press('Escape');
  await page.getByRole('dialog').waitFor({ state: 'detached' });
  await page.getByRole('button', { name: 'Mở danh sách sản phẩm' }).click();
  await page.getByRole('button', { name: 'Vòng thử 2', exact: true }).hover();
  await page.mouse.wheel(0, 1400);
  // The mini list matches the current element. Item 15 belongs to a different one.
  assert.equal(await page.getByRole('button', { name: 'Vòng thử 15', exact: true }).count(), 0);
  await page.getByRole('button', { name: 'Vòng thử 14', exact: true }).click();
  await page.waitForURL('**/products/vong-14');
  await page.goto(base + '/products/vong-15');
  await page.getByText('Hết hàng', { exact: true }).first().waitFor();
  assert.equal(await page.getByRole('button', { name: 'Hết hàng', exact: true }).isDisabled(), true);
  await page.screenshot({ path: '/tmp/little-gem-catalog-detail.png', fullPage: true });
});
test('detail distinguishes server failure from 404 and can retry', async t => {
  const { page, state } = await setup(t);
  state.failDetail = true;
  await page.goto(base + '/products/vong-1');
  await page.getByText('Không thể tải sản phẩm. Vui lòng thử lại.').waitFor();
  state.failDetail = false;
  await page.getByRole('button', { name: 'Thử lại', exact: true }).click();
  await page.getByText('Còn 3 sản phẩm', { exact: true }).waitFor();
  await page.goto(base + '/products/khong-ton-tai');
  await page.getByText('Không tìm thấy sản phẩm.', { exact: true }).waitFor();
  await page.getByRole('link', { name: 'Về trang chủ', exact: true }).click();
  await page.waitForURL(base + '/');
});
test('malformed product address does not crash the app', async t => {
  const { page } = await setup(t);
  await page.goto(base + '/');
  await page.evaluate(() => { history.pushState({}, '', '/products/%E0%A4%A'); window.dispatchEvent(new PopStateEvent('popstate')); });
  await page.getByText('Không tìm thấy sản phẩm.', { exact: true }).waitFor();
});
test('home empty and failure states are visible and retryable', async t => {
  const { page, state } = await setup(t);
  state.failList = true;
  await page.goto(base + '/');
  await page.getByText('Không thể tải sản phẩm. Vui lòng thử lại.').waitFor();
  state.failList = false;
  await page.getByRole('button', { name: 'Thử lại', exact: true }).click();
  await page.locator('.page2-product-card').first().waitFor();
});

test('long product text and VND prices remain visible without overlapping', async t => {
  const { page, state } = await setup(t);
  state.longDetail = true;
  await page.goto(base + '/products/vong-1');
  await page.getByRole('heading', { level: 1 }).waitFor();
  const name = await page.getByRole('heading', { level: 1 }).boundingBox();
  const material = await page.locator('.page2-product-summary > .fg-a72c22e597').boundingBox();
  const price = await page.locator('.fg-b7125f716d').boundingBox();
  const original = await page.locator('.fg-72a25f5bed').boundingBox();
  const cartIcon = await page.locator('.page2-purchase .fg-28673a89db').boundingBox();
  const cartLabel = await page.locator('.page2-purchase .fg-010f54d473').boundingBox();
  assert(cartIcon.x + cartIcon.width <= cartLabel.x, 'cart label must not overlap its icon');
  assert(name.x + name.width <= 1440, 'name must fit viewport');
  assert(name.y + name.height <= material.y, 'name must not overlap material');
  assert(price.x + price.width <= original.x || price.y + price.height <= original.y, 'VND prices must not overlap');
  await page.screenshot({ path: '/tmp/little-gem-catalog-long-detail.png', fullPage: true });
});

test('home explains empty collections', async t => {
  const { page, state } = await setup(t);
  state.empty = true;
  await page.goto(base + '/');
  await page.getByText('Chưa có sản phẩm trong bộ sưu tập này.').waitFor();
});
