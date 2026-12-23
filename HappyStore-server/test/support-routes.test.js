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

test('customer and admin support endpoints require authentication', async () => {
  const requests = [
    ['GET', '/api/support/messages'],
    ['POST', '/api/support/messages'],
    ['GET', '/api/support/admin/conversations'],
    ['GET', '/api/support/admin/conversations/1/messages'],
    ['POST', '/api/support/admin/conversations/1/messages'],
  ];

  for (const [method, path] of requests) {
    const response = await fetch(`${baseUrl}${path}`, {
      method,
      headers: method === 'POST' ? { 'Content-Type': 'application/json' } : {},
      body: method === 'POST' ? JSON.stringify({ text: 'test' }) : undefined,
    });
    assert.equal(response.status, 401, `${method} ${path}`);
  }
});
