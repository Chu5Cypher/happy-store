import assert from 'node:assert/strict';
import { test } from 'node:test';
import { createSupportEmail } from '../src/services/supportEmail.js';

const configuredEnv = {
  SMTP_HOST: 'smtp.example.test',
  SMTP_PORT: '587',
  SMTP_SECURE: 'false',
  SMTP_USER: 'sender@example.test',
  SMTP_PASSWORD: 'test-secret',
  SMTP_FROM: 'HappyStore <sender@example.test>',
  SUPPORT_EMAIL: 'support@example.test',
};

test('support email sends customer messages to the configured admin inbox', async () => {
  const sent = [];
  const email = createSupportEmail({
    env: configuredEnv,
    createTransport: (options) => ({
      async sendMail(message) {
        sent.push({ options, message });
      },
    }),
  });

  const result = await email.notifyAdmin(
    { id: 8, fullName: 'Customer', email: 'customer@example.test' },
    { topic: 'Order', text: 'Where is my order?' }
  );

  assert.equal(result, 'sent');
  assert.equal(sent[0].message.to, 'support@example.test');
  assert.match(sent[0].message.text, /Where is my order\?/);
  assert.equal(sent[0].options.auth.pass, 'test-secret');
});

test('support email notifies the customer and safely skips missing SMTP config', async () => {
  const sent = [];
  const email = createSupportEmail({
    env: configuredEnv,
    createTransport: () => ({
      async sendMail(message) {
        sent.push(message);
      },
    }),
  });
  const result = await email.notifyCustomer(
    { fullName: 'Customer', email: 'customer@example.test' },
    { text: 'Shop response' }
  );
  assert.equal(result, 'sent');
  assert.equal(sent[0].to, 'customer@example.test');
  assert.match(sent[0].text, /Shop response/);

  const unconfigured = createSupportEmail({ env: {} });
  assert.equal(
    await unconfigured.notifyAdmin(
      { id: 1, fullName: 'Customer', email: 'customer@example.test' },
      { text: 'Hello' }
    ),
    'not_configured'
  );
});
