import assert from 'node:assert/strict';
import { after, before, test } from 'node:test';
import app from '../src/app.js';

let server;
let baseUrl;

before(async () => {
  server = app.listen(0);
  await new Promise((resolve) => server.once('listening', resolve));
  baseUrl = `http://127.0.0.1:${server.address().port}/api`;
});

after(async () => {
  await new Promise((resolve, reject) => {
    server.close((error) => (error ? reject(error) : resolve()));
  });
});

test('invalid product bodies return field-level validation errors before database access', async () => {
  const response = await fetch(`${baseUrl}/products`, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({
      code: '',
      name: 'A',
      categoryCode: '',
      price: -1,
      stock: -1,
    }),
  });
  const payload = await response.json();

  assert.equal(response.status, 400);
  assert.equal(payload.message, 'Dữ liệu không hợp lệ');
  assert.ok(payload.errors.some((error) => error.field === 'price'));
  assert.ok(payload.errors.some((error) => error.field === 'categoryCode'));
});

test('invalid search and identifier parameters return 400 without querying MySQL', async () => {
  const queryResponse = await fetch(`${baseUrl}/products?sort=unknown&page=0`);
  const queryPayload = await queryResponse.json();
  assert.equal(queryResponse.status, 400);
  assert.equal(queryPayload.errors.length, 2);

  const idResponse = await fetch(`${baseUrl}/products/not-an-id`);
  assert.equal(idResponse.status, 400);
});
