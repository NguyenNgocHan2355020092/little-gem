import test from 'node:test';
import assert from 'node:assert/strict';
import { profileInput, addressInput, checkoutInput } from '../src/domain.js';

test('profile and address validate real customer data', () => {
  const profile = { name: ' Khách hàng ', email: 'CUSTOMER@example.test', phone: '0901234567', gender: 'female', dateOfBirth: '2000-02-29' };
  assert.equal(profileInput.parse(profile).name, 'Khách hàng');
  assert.equal(profileInput.parse(profile).email, 'customer@example.test');
  assert.equal(profileInput.safeParse({ ...profile, dateOfBirth: '2001-02-29' }).success, false);
  assert.equal(profileInput.safeParse({ ...profile, dateOfBirth: '2999-01-01' }).success, false);
  assert.equal(profileInput.safeParse({ ...profile, phone: 'bad' }).success, false);
  assert.equal(addressInput.safeParse({ recipient: 'Khách', phone: '0901234567', address: '123 Đường A', ward: 'Phường A', regionId: 1, isDefault: true }).success, true);
  assert.equal(addressInput.safeParse({ recipient: 'Khách', phone: 'bad', address: '123 Đường A', ward: '', regionId: 0 }).success, false);
});

test('checkout rejects unsupported methods instead of silently turning them into COD', () => {
  const order = { requestKey: 'ab00c4a2-4294-46df-9cde-df5cc0c27d68', expectedTotal: 100000, items: [{ productId: '1', quantity: 1 }], regionId: 1, recipient: 'Khách', phone: '0901234567', address: '123 Đường A', ward: 'Phường A' };
  assert.equal(checkoutInput.safeParse(order).success, true);
  assert.equal(checkoutInput.safeParse({ ...order, paymentMethod: 'card' }).success, false);
  assert.equal(checkoutInput.safeParse({ ...order, deliveryMethod: 'express' }).success, false);
});
