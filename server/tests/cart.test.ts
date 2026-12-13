import test from 'node:test';
import assert from 'node:assert/strict';
import { readCart, saveCart, addToCart } from '../../src/commerce/api.ts';
let stored: string | null = null;
const events: string[] = [];
Object.defineProperty(globalThis, 'localStorage', { configurable: true, value: {
  getItem: () => stored,
  setItem: (_key: string, value: string) => { stored = value; },
} });
Object.defineProperty(globalThis, 'window', { configurable: true, value: {
  dispatchEvent: (event: Event) => { events.push(event.type); },
} });
test.beforeEach(() => { stored = null; events.length = 0; });
test('cart recovers valid rows, discards malformed data and merges duplicate IDs', () => {
  stored = JSON.stringify([null, {}, { productId: '1', quantity: 2 }, { productId: '1', quantity: 3 },
    { productId: '', quantity: 1 }, { productId: '2', quantity: 0 }, { productId: '3', quantity: 1.5 },
    { productId: '9223372036854775808', quantity: 1 }]);
  assert.deepEqual(readCart(), [{ productId: '1', quantity: 5 }]);
});
test('adding respects current stock including quantities already in cart', () => {
  addToCart('1', 2, 3);
  assert.throws(() => addToCart('1', 2, 3), /Chỉ còn 3/);
  assert.deepEqual(readCart(), [{ productId: '1', quantity: 2 }]);
  addToCart('1', 1, 3);
  assert.deepEqual(readCart(), [{ productId: '1', quantity: 3 }]);
});
test('cart rejects invalid quantities and does not silently truncate additions', () => {
  for (const quantity of [0, -1, 1.5, NaN, 1000]) assert.throws(() => addToCart('1', quantity, 2000));
  assert.throws(() => addToCart('1', 1, 0), /Hết hàng/);
  addToCart('1', 999, 2000);
  assert.throws(() => addToCart('1', 1, 2000), /999/);
  assert.deepEqual(readCart(), [{ productId: '1', quantity: 999 }]);
});
test('storage failure is understandable and never announces a saved cart', () => {
  const original = localStorage.setItem;
  localStorage.setItem = () => { throw new Error('QuotaExceededError'); };
  try {
    assert.throws(() => saveCart([{ productId: '1', quantity: 1 }]), /Không thể lưu giỏ hàng/);
    assert.deepEqual(events, []);
  } finally { localStorage.setItem = original; }
});
test('successful save notifies the same-tab cart and malformed JSON is safe', () => {
  stored = '{invalid'; assert.deepEqual(readCart(), []);
  saveCart([{ productId: '1', quantity: 1 }]);
  assert.deepEqual(events, ['cartchange']);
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
