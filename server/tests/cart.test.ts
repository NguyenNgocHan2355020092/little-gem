import test from 'node:test';
import assert from 'node:assert/strict';
import { loadCart, setCartQuantity, addToCart, ApiError } from '../../src/commerce/api.ts';
const stored = new Map<string, string>();
const events: string[] = [];
Object.defineProperty(globalThis, 'localStorage', { configurable: true, value: {
  removeItem: (key: string) => stored.delete(key),
  getItem: (key: string) => stored.get(key) ?? null,
  setItem: (key: string, value: string) => { stored.set(key, value); },
} });
Object.defineProperty(globalThis, 'window', { configurable: true, value: {
  dispatchEvent: (event: Event) => { events.push(event.type); },
} });
const realFetch = globalThis.fetch;
const item = { productId: '1', quantity: 2 };
const oldKey = 'little-gem-cart:42';
test.beforeEach(() => { stored.clear(); events.length = 0; });
test.afterEach(() => { globalThis.fetch = realFetch; });

test('concurrent loads import only the signed-in account once, cleaning malformed lines', async () => {
  stored.set(oldKey, JSON.stringify([null, {}, item, { productId: '1', quantity: 3 },
    { productId: '', quantity: 1 }, { productId: '2', quantity: 0 }, { productId: '3', quantity: 1.5 },
    { productId: '9223372036854775808', quantity: 1 }]));
  const calls: string[] = [];
  globalThis.fetch = async (url, init) => {
    calls.push(String(url));
    if (init?.method === 'POST') assert.deepEqual(JSON.parse(String(init.body)), {
      customerId: '42', items: [{ productId: '1', quantity: 5 }],
    });
    return Response.json({ customerId: '42', items: [item] });
  };
  await Promise.all([loadCart('42'), loadCart('42')]);
  assert.equal(stored.has(oldKey), false);
  assert.deepEqual((await loadCart('42')).items, [item]);
  assert.deepEqual(calls, ['/api/cart/import', '/api/cart']);
});

test('no fallback to a shared cart or another customer on this browser', async () => {
  stored.set('little-gem-cart', JSON.stringify([item]));
  stored.set('little-gem-cart:43', JSON.stringify([item]));
  stored.set(oldKey, '{invalid');
  globalThis.fetch = async (url, init) => {
    assert.equal(url, '/api/cart');
    assert.equal(init?.method, 'GET');
    return Response.json({ customerId: '42', items: [] });
  };
  assert.deepEqual((await loadCart('42')).items, []);
  assert.equal(stored.get('little-gem-cart:43'), JSON.stringify([item]));
});

test('failed or wrong-account responses retain the scoped cart for retry and expose no items', async () => {
  stored.set(oldKey, JSON.stringify([item]));
  globalThis.fetch = async () => Response.json({ message: 'Không thể lưu giỏ hàng.' }, { status: 503 });
  await assert.rejects(loadCart('42'), /Không thể lưu giỏ hàng/);
  globalThis.fetch = async () => Response.json({ customerId: '43', items: [item] });
  await assert.rejects(loadCart('42'), error => error instanceof ApiError && error.code === 'ACCOUNT_CHANGED');
  assert.equal(stored.get(oldKey), JSON.stringify([item]));
  assert.deepEqual(events, []);
});

test('cart rejects invalid quantities and server stock conflicts without reporting success', async () => {
  for (const quantity of [0, -1, 1.5, NaN, 1000])
    await assert.rejects(addToCart('42', '1', quantity, 2000), /Số lượng/);
  await assert.rejects(addToCart('42', '1', 1, 0), /Hết hàng/);
  globalThis.fetch = async () => Response.json({ message: 'Chỉ còn 3 sản phẩm.' }, { status: 409 });
  await assert.rejects(addToCart('42', '1', 2, 3), /Chỉ còn 3/);
  assert.deepEqual(events, []);
});

test('only confirmed writes notify the UI, even with browser storage blocked', async () => {
  const original = localStorage.setItem;
  const calls: unknown[] = [];
  localStorage.setItem = () => { throw new Error('QuotaExceededError'); };
  globalThis.fetch = async (url, init) => {
    calls.push([url, init?.method, JSON.parse(String(init?.body))]);
    return Response.json({ customerId: '42', items: init?.method === 'POST' ? [item] : [] });
  };
  try {
    await addToCart('42', '1', 2);
    await setCartQuantity('42', item, 0);
    assert.deepEqual(calls, [
      ['/api/cart', 'POST', { customerId: '42', ...item }],
      ['/api/cart', 'PUT', { customerId: '42', productId: '1', expectedQuantity: 2, quantity: 0 }],
    ]);
    assert.deepEqual(events, ['cartchange', 'cartchange']);
  } finally { localStorage.setItem = original; }
});

test('API keeps HTTP status and explains rate limiting even for plain-text responses', async () => {
  const { api, ApiError } = await import('../../src/commerce/api.ts');
  const original = globalThis.fetch;
  globalThis.fetch = async () => new Response('Too many requests', { status: 429 });
  try { await assert.rejects(api('/auth/login', 'POST', {}), error => error instanceof ApiError && error.status === 429 && /quá nhiều lần/.test(error.message)); }
  finally { globalThis.fetch = original; }
});
test('API network errors give a readable message', async () => {
  const { api } = await import('../../src/commerce/api.ts');
  const original = globalThis.fetch;
  globalThis.fetch = async () => { throw new TypeError('Failed to fetch'); };
  try { await assert.rejects(api('/auth/me'), /Không thể kết nối máy chủ/); }
  finally { globalThis.fetch = original; }
});
