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

test('protected write and management endpoints require authentication before database access', async () => {
  const requests = [
    fetch(`${baseUrl}/auth/me`),
    fetch(`${baseUrl}/orders/my`),
    fetch(`${baseUrl}/orders/admin`),
    fetch(`${baseUrl}/orders/1/resend-receipt`, { method: 'POST' }),
    fetch(`${baseUrl}/orders`, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({}),
    }),
    fetch(`${baseUrl}/products`, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({}),
    }),
    fetch(`${baseUrl}/banners/admin`),
    fetch(`${baseUrl}/banners`, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({}),
    }),
    fetch(`${baseUrl}/banners/1`, {
      method: 'PUT',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({}),
    }),
    fetch(`${baseUrl}/banners/1`, { method: 'DELETE' }),
    fetch(`${baseUrl}/images`),
    fetch(`${baseUrl}/brands/admin`),
    fetch(`${baseUrl}/news/admin`),
    fetch(`${baseUrl}/news`, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({}),
    }),
    fetch(`${baseUrl}/news/1`, {
      method: 'PUT',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({}),
    }),
    fetch(`${baseUrl}/news/1`, { method: 'DELETE' }),
    fetch(`${baseUrl}/reviews/admin`),
    fetch(`${baseUrl}/reviews/products/1`, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({}),
    }),
    fetch(`${baseUrl}/reviews/1/approval`, {
      method: 'PATCH',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({}),
    }),
    fetch(`${baseUrl}/reviews/1`, { method: 'DELETE' }),
  ];
  const responses = await Promise.all(requests);

  assert.deepEqual(
    responses.map((response) => response.status),
    Array(20).fill(401)
  );
});

test('registration validation runs before persistence', async () => {
  const response = await fetch(`${baseUrl}/auth/register`, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({
      fullName: 'A',
      email: 'bad',
      phone: '123',
      password: '12345678',
    }),
  });

  assert.equal(response.status, 400);
});

test('Google login validates ID token input before attempting verification', async () => {
  const response = await fetch(`${baseUrl}/auth/google`, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({}),
  });

  assert.equal(response.status, 400);
});
