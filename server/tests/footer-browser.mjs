import assert from 'node:assert/strict';
import { test, before, after } from 'node:test';
import { chromium } from 'playwright';

const base = process.env.UI_BASE_URL || 'http://127.0.0.1:5180';
const facebook = 'https://www.facebook.com/share/1C62TCTZhX/?mibextid=wwXIfr';
let browser;
before(async () => {
  browser = await chromium.launch({ headless: true, executablePath: process.env.CHROMIUM_PATH || '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome' });
});
after(async () => { await browser?.close(); });
async function setup(t) {
  const context = await browser.newContext({ viewport: { width: 1728, height: 1117 } });
  t.after(() => context.close());
  // Isolate UI checks from shop accounts and data.
  await context.route('**/api/**', route => route.fulfill({
    status: route.request().url().includes('/auth/me') ? 401 : 200,
    contentType: 'application/json', body: route.request().url().includes('/special-programs')
      ? JSON.stringify([{ id: '1', name: 'Vòng', slug: 'vong', bannerUrl: '/assets/banners/sac-tram.webp' }]) : '[]',
  }));
  const page = await context.newPage();
  const errors = [];
  page.on('pageerror', error => errors.push(error.message));
  t.after(() => assert.deepEqual(errors, []));
  return page;
}

test('shared footer preserves local branding, contacts and social interactions', async t => {
  const page = await setup(t);
  await page.goto(base);
  const footer = page.locator('footer');
  await footer.scrollIntoViewIfNeeded();
  await page.evaluate(() => document.fonts.ready);
  const geometry = await page.locator('.page2-home').evaluate(root => ({
    footerTop: root.querySelector('footer').offsetTop,
    footerBottom: root.querySelector('footer').offsetTop + root.querySelector('footer').offsetHeight,
    productsBottom: root.querySelector('.page2-home-products').offsetTop + root.querySelector('.page2-home-products').offsetHeight,
    height: root.offsetHeight,
  }));
  assert.equal(geometry.footerTop, 2005);
  assert.ok(geometry.footerTop > geometry.productsBottom);
  assert.equal(geometry.footerBottom, geometry.height);
  assert.equal(await footer.getByRole('link', { name: 'focusvietnam65620@gmail.com', exact: true }).getAttribute('href'), 'mailto:focusvietnam65620@gmail.com');
  assert.equal(await footer.getByRole('link', { name: '84 339 355 333', exact: true }).getAttribute('href'), 'tel:+84339355333');
  assert.match(await footer.innerText(), /Little Gems/);
  assert.match(await footer.innerText(), /VND ₫/);
  assert.match(await footer.innerText(), /COD/);
  assert.doesNotMatch(await footer.innerText(), /Aurel|USD|Visa|Mastercard|Apple Pay/);
  assert.equal(await footer.getByText('Thẻ quà tặng', { exact: true }).count(), 1);
  assert.equal(await footer.locator('img').evaluateAll(images => images.every(img => img.complete && img.naturalWidth > 0)), true);
  await page.context().route('https://www.facebook.com/**', route => route.fulfill({ contentType: 'text/html', body: '<title>Facebook link test</title>' }));
  const popupPromise = page.context().waitForEvent('page');
  await footer.getByRole('link', { name: 'Facebook', exact: true }).click();
  const popup = await popupPromise;
  await popup.waitForLoadState();
  assert.equal(popup.url(), facebook);
  await popup.close();
  const instagram = footer.getByRole('button', { name: 'Instagram', exact: true });
  await instagram.focus();
  await page.keyboard.press('Enter');
  await footer.getByText('Sẽ cập nhật sớm', { exact: true }).waitFor();
  await page.waitForFunction(() => {
    const notice = document.querySelector('.footer-coming-soon');
    return notice && Number(getComputedStyle(notice).opacity) < .8;
  });
  await instagram.click();
  assert.ok(await footer.locator('.footer-coming-soon').evaluate(e => Number(getComputedStyle(e).opacity) > .9));
  await footer.locator('.footer-coming-soon').waitFor({ state: 'detached' });
  assert.equal(new URL(page.url()).pathname, '/');
});

test('footer stays inside scaled catalog pages and mobile customer pages', async t => {
  const page = await setup(t);
  for (const path of ['/', '/collections/bracelet', '/login']) {
    for (const width of [320, 390, 768, 1440]) {
      await page.setViewportSize({ width, height: 1000 });
      await page.goto(base + path);
      const footer = page.locator('footer');
      await footer.scrollIntoViewIfNeeded();
      await page.evaluate(() => document.fonts.ready);
      const box = await footer.boundingBox();
      assert.ok(box.x >= -1 && box.x + box.width <= width + 1, `${path} at ${width}`);
      assert.equal(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), true);
    }
  }
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.locator('footer').getByRole('button', { name: 'Instagram' }).click();
  await page.locator('.footer-coming-soon').waitFor();
  await page.locator('.footer-coming-soon').waitFor({ state: 'detached' });
});
