import assert from 'node:assert/strict';
import { after, before, test } from 'node:test';
import {
  idParamSchema,
  productQuerySchema,
  productSchema,
} from '../src/validators/product.schema.js';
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

test('invalid product bodies include field-level validation issues', () => {
  const result = productSchema.safeParse({
    code: '',
    name: 'A',
    categoryCode: '',
    price: -1,
    stock: -1,
  });

  assert.equal(result.success, false);
  assert.ok(result.error.issues.some((issue) => issue.path[0] === 'price'));
  assert.ok(result.error.issues.some((issue) => issue.path[0] === 'categoryCode'));
});

test('invalid search and identifier parameters return 400 before querying MySQL', async () => {
  const queryResponse = await fetch(`${baseUrl}/products?sort=unknown&page=0`);
  const queryPayload = await queryResponse.json();
  assert.equal(queryResponse.status, 400);
  assert.equal(queryPayload.errors.length, 2);

  const idResponse = await fetch(`${baseUrl}/products/not-an-id`);
  assert.equal(idResponse.status, 400);

  assert.equal(productQuerySchema.safeParse({ sort: 'unknown' }).success, false);
  assert.equal(idParamSchema.safeParse({ id: '0' }).success, false);
});
