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

test('order receipt is sent only after the order commit returns', async () => {
  const events = [];
  const controller = createOrderController({
    orderModel: {
      create: async () => {
        events.push('committed');
        return { id: 44 };
      },
    },
    deliveryModel: {
      claim: async (id) => {
        assert.equal(id, 44);
        events.push('claimed');
        return true;
      },
      markSent: async () => events.push('sent'),
      markFailed: async () => events.push('failed'),
    },
    receiptEmail: {
      isConfigured: () => true,
      send: async (_order, email) => {
        assert.equal(email, 'customer@example.test');
        events.push('email');
      },
    },
    logger: { error: () => assert.fail('unexpected email error') },
  });
  const response = createResponse();

  await controller.create(
    {
      user: { id: 12, role: 'customer', email: 'customer@example.test' },
      valid: { body: { customerName: 'Customer' } },
    },
    response
  );

  assert.deepEqual(events, ['committed', 'claimed', 'email', 'sent']);
  assert.equal(response.statusCode, 201);
  assert.equal(response.body.emailStatus, 'sent');
});

test('receipt email failure does not turn a committed order into an API failure', async () => {
  const events = [];
  const controller = createOrderController({
    orderModel: { create: async () => ({ id: 45 }) },
    deliveryModel: {
      claim: async () => true,
      markSent: async () => assert.fail('failed email cannot be marked sent'),
      markFailed: async (id, code) => events.push([id, code]),
    },
    receiptEmail: {
      isConfigured: () => true,
      send: async () => {
        throw Object.assign(new Error('SMTP password must not be logged'), {
          code: 'ESMTP',
        });
      },
    },
    logger: {
      error: (message, details) => events.push([message, details.orderId, details.code]),
    },
  });
  const response = createResponse();

  await controller.create(
    {
      user: { id: 12, role: 'customer', email: 'customer@example.test' },
      valid: { body: { customerName: 'Customer' } },
    },
    response
  );

  assert.equal(response.statusCode, 201);
  assert.equal(response.body.emailStatus, 'failed');
  assert.deepEqual(events, [
    [45, 'ESMTP'],
    ['Order receipt email failed', 45, 'ESMTP'],
  ]);
});

test('repeated order email claim skips a second send', async () => {
  let sends = 0;
  const controller = createOrderController({
    orderModel: { create: async () => ({ id: 46 }) },
    deliveryModel: {
      claim: async () => false,
      markSent: async () => assert.fail('existing claim must not be modified'),
      markFailed: async () => assert.fail('existing claim must not be modified'),
    },
    receiptEmail: {
      isConfigured: () => true,
      send: async () => {
        sends += 1;
      },
    },
    logger: { error: () => assert.fail('unexpected email error') },
  });

  const response = createResponse();
  await controller.create(
    {
      user: { id: 12, role: 'customer', email: 'customer@example.test' },
      valid: { body: { customerName: 'Customer' } },
    },
    response
  );

  assert.equal(sends, 0);
  assert.equal(response.body.emailStatus, 'already_attempted');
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

test('admin can manually resend an order receipt to its registered customer email', async () => {
  const events = [];
  const controller = createOrderController({
    orderModel: {
      findById: async (id) => ({
        id,
        customerEmail: 'buyer@example.test',
        items: [],
      }),
    },
    deliveryModel: {
      claimRetry: async (id) => {
        events.push(['claim', id]);
        return true;
      },
      markSent: async (id) => events.push(['sent', id]),
      markFailed: async () => assert.fail('successful resend should not fail'),
    },
    receiptEmail: {
      isConfigured: () => true,
      send: async (order, recipient) =>
        events.push(['send', order.id, recipient]),
    },
    logger: { error: () => assert.fail('unexpected resend failure') },
  });
  const response = createResponse();

  await controller.resendReceipt(
    { valid: { params: { id: 64 } } },
    response
  );

  assert.deepEqual(events, [
    ['claim', 64],
    ['send', 64, 'buyer@example.test'],
    ['sent', 64],
  ]);
  assert.equal(response.body.emailStatus, 'sent');
  assert.equal(response.body.recipientEmail, 'buyer@example.test');
});

test('manual resend gives safe remediation for Gmail authentication failures', async () => {
  const controller = createOrderController({
    orderModel: {
      findById: async () => ({
        id: 65,
        customerEmail: 'buyer@example.test',
        items: [],
      }),
    },
    deliveryModel: {
      claimRetry: async () => true,
      markFailed: async () => {},
    },
    receiptEmail: {
      isConfigured: () => true,
      send: async () => {
        throw Object.assign(new Error('credentials withheld'), {
          code: 'EAUTH',
        });
      },
    },
    logger: { error: () => {} },
  });

  await assert.rejects(
    controller.resendReceipt({ valid: { params: { id: 65 } } }, createResponse()),
    (error) =>
      error.status === 502 &&
      error.message.includes('Google App Password') &&
      !error.message.includes('credentials withheld')
  );
});

test('automatic receipt reports a Gmail authentication failure without exposing SMTP details', async () => {
  const controller = createOrderController({
    orderModel: { create: async () => ({ id: 66 }) },
    deliveryModel: {
      claim: async () => true,
      markFailed: async () => {},
    },
    receiptEmail: {
      isConfigured: () => true,
      send: async () => {
        throw Object.assign(new Error('private SMTP details'), {
          code: 'EAUTH',
        });
      },
    },
    logger: {
      error: (_message, details) => {
        assert.equal(details.code, 'EAUTH');
        assert.match(details.hint, /Google App Password/);
        assert.equal(JSON.stringify(details).includes('private SMTP details'), false);
      },
    },
  });
  const response = createResponse();

  await controller.create(
    {
      user: { id: 12, role: 'customer', email: 'buyer@example.test' },
      valid: { body: { customerName: 'Buyer' } },
    },
    response
  );

  assert.equal(response.statusCode, 201);
  assert.equal(response.body.emailStatus, 'auth_failed');
});
