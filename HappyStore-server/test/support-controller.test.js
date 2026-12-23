import assert from 'node:assert/strict';
import { test } from 'node:test';
import { createSupportController } from '../src/controllers/support.controller.js';

function responseRecorder() {
  return {
    statusCode: 200,
    status(code) {
      this.statusCode = code;
      return this;
    },
    json(payload) {
      this.payload = payload;
      return this;
    },
  };
}

test('customer messages persist under authenticated user and notify admin after save', async () => {
  const calls = [];
  const controller = createSupportController({
    supportModel: {
      async createMessage(message) {
        calls.push(['save', message]);
        return { id: 5, ...message };
      },
    },
    email: {
      async notifyAdmin(customer, message) {
        calls.push(['email', customer.id, message.id]);
        return 'sent';
      },
    },
  });
  const res = responseRecorder();

  await controller.createCustomerMessage(
    {
      user: { id: 12, fullName: 'Buyer', email: 'buyer@example.test' },
      valid: { body: { text: 'Need help', topic: 'Order' } },
    },
    res
  );

  assert.equal(res.statusCode, 201);
  assert.equal(res.payload.message.userId, 12);
  assert.deepEqual(calls, [
    [
      'save',
      {
        userId: 12,
        senderRole: 'customer',
        topic: 'Order',
        text: 'Need help',
      },
    ],
    ['email', 12, 5],
  ]);
});

test('customer history is always scoped to the authenticated user', async () => {
  let queriedUserId;
  const controller = createSupportController({
    supportModel: {
      async findMessagesByUser(userId) {
        queriedUserId = userId;
        return [{ id: 4, userId, senderRole: 'admin', text: 'Reply' }];
      },
    },
  });
  const res = responseRecorder();

  await controller.getCustomerMessages({ user: { id: 18 } }, res);

  assert.equal(queriedUserId, 18);
  assert.equal(res.payload[0].userId, 18);
});

test('admin replies are stored for the selected customer and email failures do not hide saved replies', async () => {
  const calls = [];
  const controller = createSupportController({
    supportModel: {
      async findCustomer(id) {
        return { id, fullName: 'Buyer', email: 'buyer@example.test' };
      },
      async createMessage(message) {
        calls.push(message);
        return { id: 6, ...message };
      },
    },
    email: {
      async notifyCustomer() {
        throw Object.assign(new Error('smtp failed'), { code: 'ECONNREFUSED' });
      },
    },
  });
  const res = responseRecorder();
  const originalError = console.error;
  console.error = () => {};
  try {
    await controller.createAdminMessage(
      { valid: { params: { userId: 12 }, body: { text: 'We replied' } } },
      res
    );
  } finally {
    console.error = originalError;
  }

  assert.equal(res.statusCode, 201);
  assert.equal(res.payload.emailNotification, 'failed');
  assert.deepEqual(calls, [
    { userId: 12, senderRole: 'admin', text: 'We replied' },
  ]);
});
