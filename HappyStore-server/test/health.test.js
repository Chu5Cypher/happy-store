import assert from 'node:assert/strict';
import { after, before, test } from 'node:test';
import app from '../src/app.js';

let server;
let baseUrl;

before(async () => {
  server = app.listen(0);
  await new Promise((resolve) => server.once('listening', resolve));
  baseUrl = `http://127.0.0.1:${server.address().port}`;
});

after(async () => {
  await new Promise((resolve, reject) => {
    server.close((error) => (error ? reject(error) : resolve()));
  });
});

test('health endpoint reports server status and timestamp', async () => {
  const response = await fetch(`${baseUrl}/api/health`);
  const payload = await response.json();

  assert.equal(response.status, 200);
  assert.equal(payload.status, 'ok');
  assert.ok(Number.isFinite(Date.parse(payload.time)));
});

test('unknown routes return a descriptive 404', async () => {
  const response = await fetch(`${baseUrl}/api/missing`);
  const payload = await response.json();

  assert.equal(response.status, 404);
  assert.equal(payload.message, 'Không tìm thấy GET /api/missing');
});
