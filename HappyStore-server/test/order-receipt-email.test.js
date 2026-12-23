import assert from 'node:assert/strict';
import { test } from 'node:test';
import { createOrderReceiptEmail } from '../src/services/orderReceiptEmail.js';

const order = {
  id: 51,
  customerName: '<Customer>',
  phone: '0901234567',
  address: '12 Nguyễn Huệ',
  createdAt: '2026-12-23 13:00:00',
  shippingFee: 30000,
  total: 530000,
  items: [
    {
      code: 'TOY001',
      name: '<img src=x onerror=alert(1)>',
      imageUrl: '/images/toy.png',
      quantity: 2,
      unitPrice: 250000,
    },
  ],
};

test('receipt email contains escaped invoice details and absolute product image URLs', async () => {
  let message;
  const service = createOrderReceiptEmail({
    env: {
      SMTP_HOST: 'smtp.example.test',
      SMTP_PORT: '587',
      SMTP_USER: 'sender@example.test',
      SMTP_PASSWORD: 'fake-password',
      SMTP_FROM: 'HappyStore <sender@example.test>',
      PUBLIC_APP_URL: 'https://shop.example.test',
    },
    createTransport: (options) => ({
      async sendMail(mail) {
        assert.equal(options.host, 'smtp.example.test');
        message = mail;
      },
    }),
  });

  await service.send(order, 'customer@example.test');

  assert.equal(message.to, 'customer@example.test');
  assert.equal(message.subject, 'Hóa đơn HappyStore #51');
  assert.match(message.html, /https:\/\/shop\.example\.test\/images\/toy\.png/);
  assert.match(message.html, /&lt;img src=x onerror=alert\(1\)&gt;/);
  assert.doesNotMatch(message.html, /<img src=x onerror=alert/);
  assert.match(message.html, /530\.000đ/);
  assert.match(message.text, /TOY001/);
});

test('receipt email omits unsafe image schemes and reports SMTP configuration', async () => {
  const service = createOrderReceiptEmail({
    env: {
      SMTP_HOST: 'smtp.example.test',
      SMTP_PORT: '587',
      SMTP_USER: 'sender@example.test',
      SMTP_PASSWORD: 'fake-password',
      SMTP_FROM: 'sender@example.test',
      PUBLIC_APP_URL: 'https://shop.example.test',
    },
    createTransport: () => ({
      async sendMail(mail) {
        assert.doesNotMatch(mail.html, /javascript:/i);
        assert.match(mail.html, /&lt;img/);
      },
    }),
  });

  await service.send(
    { ...order, items: [{ ...order.items[0], imageUrl: 'javascript:alert(1)' }] },
    'customer@example.test'
  );

  const unconfigured = createOrderReceiptEmail({ env: {} });
  assert.equal(unconfigured.isConfigured(), false);
});

test('Gmail App Password formatting spaces are removed before SMTP authentication', async () => {
  let transportOptions;
  const service = createOrderReceiptEmail({
    env: {
      SMTP_HOST: 'smtp.gmail.com',
      SMTP_PORT: '587',
      SMTP_USER: 'sender@example.test ',
      SMTP_PASSWORD: ' abcd efgh ijkl mnop ',
      SMTP_FROM: 'sender@example.test',
    },
    createTransport: (options) => {
      transportOptions = options;
      return { sendMail: async () => {} };
    },
  });

  await service.send({ id: 1, items: [] }, 'customer@example.test');

  assert.equal(transportOptions.auth.user, 'sender@example.test');
  assert.equal(transportOptions.auth.pass, 'abcdefghijklmnop');
});
