import assert from 'node:assert/strict';
import { test } from 'node:test';
import { create, findByEmail, findById } from '../src/models/user.model.js';

test('email lookup alone retrieves password hash and uses a parameter', async () => {
  let query;
  const database = {
    async query(sql, params) {
      query = { sql, params };
      return [[{ id: 8, passwordHash: '$2b$10$hash' }]];
    },
  };

  const user = await findByEmail('person@example.test', database);

  assert.equal(user.passwordHash, '$2b$10$hash');
  assert.deepEqual(query.params, ['person@example.test']);
  assert.match(query.sql, /password_hash AS passwordHash/);
});

test('public user lookup omits password hash', async () => {
  let sql;
  const database = {
    async query(statement) {
      sql = statement;
      return [[{ id: 8, fullName: 'HappyStore User', role: 'customer' }]];
    },
  };

  const user = await findById(8, database);

  assert.equal(user.role, 'customer');
  assert.doesNotMatch(sql, /password_hash/);
});

test('registration persists only a password hash and always assigns customer role', async () => {
  const queries = [];
  const database = {
    async query(sql, params) {
      queries.push({ sql, params });
      if (sql.includes('INSERT INTO users')) return [{ insertId: 8 }];
      return [[{ id: 8, role: 'customer', fullName: 'HappyStore User' }]];
    },
  };

  const user = await create(
    {
      fullName: 'HappyStore User',
      email: 'person@example.test',
      passwordHash: '$2b$10$hash',
    },
    database
  );

  assert.equal(user.role, 'customer');
  assert.deepEqual(queries[0].params, [
    'HappyStore User',
    'person@example.test',
    null,
    null,
    '$2b$10$hash',
  ]);
  assert.match(queries[0].sql, /'customer'/);
});
