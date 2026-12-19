import assert from 'node:assert/strict';
import { test } from 'node:test';
import { createOrderController } from '../src/controllers/order.controller.js';

function createResponse() {
  return {
    statusCode: 200,
    body: undefined,
    status(code) {
      this.statusCode = code;
      return this;
    },
    json(payload) {
      this.body = payload;
      return this;
    },
  };
}

test('new order owner always comes from the authenticated user', async () => {
  let input;
  const controller = createOrderController({
    orderModel: {
      create: async (order) => {
        input = order;
        return { id: 33 };
      },
    },
  });
  const response = createResponse();

  await controller.create(
    {
      user: { id: 12, role: 'customer' },
      valid: {
        body: {
          customerName: 'Customer',
          phone: '0909123456',
          address: '12 Nguyễn Huệ',
          items: [{ productId: 1, quantity: 1 }],
          userId: 900,
        },
      },
    },
    response
  );

  assert.equal(input.userId, 12);
  assert.equal(response.statusCode, 201);
});

test('customers cannot learn whether another user order exists', async () => {
  const controller = createOrderController({
    orderModel: {
      findById: async () => ({ id: 33, userId: 18 }),
    },
  });

  await assert.rejects(
    controller.getById(
      {
        user: { id: 12, role: 'customer' },
        valid: { params: { id: 33 } },
      },
      createResponse()
    ),
    (error) =>
      error.status === 404 && error.message === 'Không tìm thấy đơn hàng'
  );
});

test('admins can inspect orders belonging to other accounts', async () => {
  const order = { id: 33, userId: 18 };
  const controller = createOrderController({
    orderModel: { findById: async () => order },
  });
  const response = createResponse();

  await controller.getById(
    {
      user: { id: 12, role: 'admin' },
      valid: { params: { id: 33 } },
    },
    response
  );

  assert.equal(response.body, order);
});
