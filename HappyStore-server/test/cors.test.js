import assert from 'node:assert/strict';
import { after, before, test } from 'node:test';

process.env.CLIENT_URL = 'https://shop.happystore.test,http://localhost:5173';
const { default: app } = await import('../src/app.js');

let server;
let baseUrl;

before(async () => {
  server = app.listen(0);
  await new Promise((resolve) => server.once('listening', resolve));
  baseUrl = `http://127.0.0.1:${server.address().port}/api/health`;
});

after(async () => {
  await new Promise((resolve, reject) => {
    server.close((error) => (error ? reject(error) : resolve()));
  });
});

test('CORS reflects only explicitly allowed HappyStore origins', async () => {
  const allowed = await fetch(baseUrl, {
    headers: { Origin: 'https://shop.happystore.test' },
  });
  assert.equal(allowed.headers.get('access-control-allow-origin'), 'https://shop.happystore.test');

  const denied = await fetch(baseUrl, {
    headers: { Origin: 'https://untrusted.example' },
  });
  assert.equal(denied.headers.get('access-control-allow-origin'), null);
});
