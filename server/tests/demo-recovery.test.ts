import { test } from 'node:test';
import assert from 'node:assert/strict';
import request from 'supertest';
import { createApp } from '../src/app.js';
test('shared recovery passcode is blocked in production', async () => {
 const previous = process.env.NODE_ENV;
 process.env.NODE_ENV = 'production';
 try {
  const response = await request(createApp()).post('/api/auth/demo-recovery').set('X-Little-Gem','1').send({identifier:'nobody@example.com',code:'123456',password:'ExamplePassword123'});
  assert.equal(response.status,404);
 } finally { process.env.NODE_ENV = previous; }
});
