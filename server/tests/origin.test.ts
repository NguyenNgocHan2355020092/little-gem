import { test } from 'node:test';
import assert from 'node:assert/strict';
import request from 'supertest';
import { createApp } from '../src/app.js';

test('local frontend origins work in development while production and foreign origins remain restricted', async () => {
  const previous = process.env.NODE_ENV;
  const previousOrigin = process.env.APP_ORIGIN;
  try {
    process.env.APP_ORIGIN = 'https://shop.example';
    const app = createApp();
    const check = (origin: string) => request(app).post('/api/auth/register').set('X-Little-Gem', '1').set('Origin', origin).send({});
    process.env.NODE_ENV = 'development';
    for (const origin of ['http://localhost:5173', 'http://127.0.0.1:5173', 'http://localhost:5180', 'http://127.0.0.1:5180']) {
      assert.equal((await check(origin)).status, 400); // Reaches validation, not the origin rejection.
    }
    for (const origin of ['https://evil.example', 'http://localhost.evil.example:5180', 'http://127.0.0.1:9999', 'null']) assert.equal((await check(origin)).status, 403);
    const proxied = (origin: string, host: string) => request(app).post('/api/auth/register').set('X-Little-Gem', '1').set('Origin', origin).set('Host', host).send({});
    for (const host of ['127.0.0.1:5181', 'localhost:5182', '[::1]:5190']) {
      assert.equal((await proxied('http://' + host, host)).status, 400);
    }
    assert.equal((await proxied('http://127.0.0.1:5181', '127.0.0.1:5182')).status, 403);
    assert.equal((await proxied('http://evil.example:5181', 'evil.example:5181')).status, 403);
    process.env.NODE_ENV = 'production';
    assert.equal((await proxied('http://127.0.0.1:5181', '127.0.0.1:5181')).status, 403);
    assert.equal((await check('http://127.0.0.1:5180')).status, 403);
    assert.equal((await check('https://shop.example')).status, 400);
  } finally {
    if (previous === undefined) delete process.env.NODE_ENV; else process.env.NODE_ENV = previous;
    if (previousOrigin === undefined) delete process.env.APP_ORIGIN; else process.env.APP_ORIGIN = previousOrigin;
  }
});
