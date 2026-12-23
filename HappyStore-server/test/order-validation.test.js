import assert from 'node:assert/strict';
import { test } from 'node:test';
import { orderSchema } from '../src/validators/order.schema.js';

test('invalid orders include field-level validation issues', () => {
  const result = orderSchema.safeParse({
    customerName: 'A',
    phone: '123',
    address: '',
    items: [{ productId: 1, quantity: 0 }],
  });

  assert.equal(result.success, false);
  assert.ok(result.error.issues.some((issue) => issue.path[0] === 'phone'));
  assert.ok(
    result.error.issues.some(
      (issue) => issue.path[0] === 'items' && issue.path[2] === 'quantity'
    )
  );
});

test('order schema prevents duplicate product lines', () => {
  const result = orderSchema.safeParse({
    customerName: 'Nguyễn An',
    phone: '0909123456',
    address: '12 Nguyễn Huệ',
    items: [
      { productId: 1, quantity: 1 },
      { productId: 1, quantity: 2 },
    ],
  });

  assert.equal(result.success, false);
  assert.ok(
    result.error.issues.some((issue) => issue.message.includes('một lần'))
  );
});

test('order schema accepts UUID idempotency keys and rejects malformed keys', () => {
  const input = {
    customerName: 'Nguyễn An',
    phone: '0909123456',
    address: '12 Nguyễn Huệ',
    items: [{ productId: 1, quantity: 1 }],
  };

  assert.equal(
    orderSchema.safeParse({
      ...input,
      idempotencyKey: 'b6f1d781-cf18-41a1-9ae3-e7c8669898b2',
    }).success,
    true
  );
  assert.equal(
    orderSchema.safeParse({ ...input, idempotencyKey: 'not-a-uuid' }).success,
    false
  );
});
