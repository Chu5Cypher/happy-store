import assert from 'node:assert/strict';
import { after, before, test } from 'node:test';
import app from '../src/app.js';

let server;
let baseUrl;

before(async () => {
  server = app.listen(0);
  await new Promise((resolve) => server.once('listening', resolve));
  baseUrl = `http://127.0.0.1:${server.address().port}/api/orders`;
});

after(async () => {
  await new Promise((resolve, reject) => {
    server.close((error) => (error ? reject(error) : resolve()));
  });
});

test('invalid orders are rejected before a database connection is acquired', async () => {
  const response = await fetch(baseUrl, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({
      customerName: 'A',
      phone: '123',
      address: '',
      items: [{ productId: 1, quantity: 0 }],
    }),
  });
  const payload = await response.json();

  assert.equal(response.status, 400);
  assert.ok(payload.errors.some((error) => error.field === 'phone'));
  assert.ok(payload.errors.some((error) => error.field === 'items.0.quantity'));
});
