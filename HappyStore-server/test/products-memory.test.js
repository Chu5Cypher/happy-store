import assert from 'node:assert/strict';
import { after, before, beforeEach, test } from 'node:test';
import { products } from '../src/data/products.js';
import app from '../src/app.js';

let server;
let baseUrl;

before(async () => {
  server = app.listen(0);
  await new Promise((resolve) => server.once('listening', resolve));
  baseUrl = `http://127.0.0.1:${server.address().port}/api/products`;
});

beforeEach(() => {
  products.length = 0;
});

after(async () => {
  await new Promise((resolve, reject) => {
    server.close((error) => (error ? reject(error) : resolve()));
  });
});

const productInput = {
  code: 'LGSP900',
  name: 'Bộ xếp hình HappyStore',
  brand: 'WonderCube',
  categoryCode: 'LG',
  price: 250000,
  stock: 5,
};

test('product CRUD uses HappyStore product fields and REST status codes', async () => {
  const createdResponse = await fetch(baseUrl, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify(productInput),
  });
  const created = await createdResponse.json();

  assert.equal(createdResponse.status, 201);
  assert.equal(created.code, productInput.code);

  const listed = await fetch(`${baseUrl}?keyword=x%E1%BA%BFp&categoryCode=LG`);
  assert.equal((await listed.json()).length, 1);

  const updatedResponse = await fetch(`${baseUrl}/${created.id}`, {
    method: 'PUT',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ price: 220000, stock: 3 }),
  });
  assert.equal(updatedResponse.status, 200);
  assert.equal((await updatedResponse.json()).price, 220000);

  const deletedResponse = await fetch(`${baseUrl}/${created.id}`, {
    method: 'DELETE',
  });
  assert.equal(deletedResponse.status, 204);

  const missingResponse = await fetch(`${baseUrl}/${created.id}`);
  assert.equal(missingResponse.status, 404);
});

test('invalid creation and update are rejected without mutating products', async () => {
  const invalidResponse = await fetch(baseUrl, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ ...productInput, price: -1 }),
  });
  assert.equal(invalidResponse.status, 400);

  const createdResponse = await fetch(baseUrl, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify(productInput),
  });
  const created = await createdResponse.json();
  const updateResponse = await fetch(`${baseUrl}/${created.id}`, {
    method: 'PUT',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ price: -1 }),
  });

  assert.equal(updateResponse.status, 400);
  assert.equal(products[0].price, productInput.price);
});
