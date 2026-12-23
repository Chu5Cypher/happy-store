import assert from 'node:assert/strict';
import { test } from 'node:test';
import {
  create,
  findAllForAdmin,
  findByUser,
} from '../src/models/order.model.js';

function createFakeDatabase({ stock = 4, failOnItemInsert = false } = {}) {
  const state = {
    began: false,
    committed: false,
    rolledBack: false,
    released: false,
    stock,
    orderItems: [],
    queries: [],
  };
  const connection = {
    async beginTransaction() {
      state.began = true;
    },
    async commit() {
      state.committed = true;
    },
    async rollback() {
      state.rolledBack = true;
    },
    release() {
      state.released = true;
    },
    async query(sql, params) {
      state.queries.push({ sql, params });
      if (sql.includes('FOR UPDATE')) {
        return [[{ id: 2, code: 'LGSP001', name: 'Bộ lắp ghép', price: 250000, stock: state.stock }]];
      }
      if (sql.includes('INSERT INTO orders')) {
        return [{ insertId: 31 }];
      }
      if (sql.includes('INSERT INTO order_items')) {
        if (failOnItemInsert) throw new Error('injected item insert failure');
        state.orderItems.push(params);
        return [{ affectedRows: 1 }];
      }
      if (sql.includes('UPDATE products')) {
        state.stock -= params[0];
        return [{ affectedRows: 1 }];
      }
      if (sql.includes('FROM orders o')) {
        return [[{
          id: 31,
          userId: null,
          customerName: 'Nguyễn An',
          phone: '0901234567',
          address: '12 Nguyễn Huệ',
          total: 500000,
          shippingFee: 0,
          status: 'pending',
          createdAt: '2026-12-19 10:00:00',
        }]];
      }
      if (sql.includes('FROM order_items')) {
        return [[{
          productId: 2,
          code: 'LGSP001',
          name: 'Bộ lắp ghép',
          imageUrl: '/images/lego-tauvutru.jpg',
          quantity: 2,
          unitPrice: 250000,
        }]];
      }
      throw new Error(`Unexpected SQL in test: ${sql}`);
    },
  };
  return {
    state,
    database: { getConnection: async () => connection },
  };
}

const input = {
  customerName: 'Nguyễn An',
  phone: '0901234567',
  address: '12 Nguyễn Huệ',
  items: [{ productId: 2, quantity: 2 }],
};

test('order uses locked database prices and commits stock changes together', async () => {
  const { database, state } = createFakeDatabase();
  const order = await create(input, database);

  assert.equal(order.total, 500000);
  assert.equal(order.items[0].unitPrice, 250000);
  assert.equal(order.items[0].imageUrl, '/images/lego-tauvutru.jpg');
  assert.equal(state.stock, 2);
  assert.equal(state.committed, true);
  assert.equal(state.rolledBack, false);
  assert.equal(state.released, true);
});

test('order rolls back and releases its connection when stock is insufficient', async () => {
  const { database, state } = createFakeDatabase({ stock: 1 });

  await assert.rejects(
    create(input, database),
    (error) => error.status === 409
  );

  assert.equal(state.committed, false);
  assert.equal(state.rolledBack, true);
  assert.equal(state.released, true);
});

test('order rolls back and releases its connection after a write failure', async () => {
  const { database, state } = createFakeDatabase({ failOnItemInsert: true });

  await assert.rejects(create(input, database), /injected item insert failure/);

  assert.equal(state.committed, false);
  assert.equal(state.rolledBack, true);
  assert.equal(state.released, true);
});

test('duplicate checkout idempotency key returns the existing users order without reordering', async () => {
  const idempotencyKey = 'b6f1d781-cf18-41a1-9ae3-e7c8669898b2';
  const state = { rolledBack: false, released: false, stockQueries: 0 };
  let idempotencyLookups = 0;
  const connection = {
    async beginTransaction() {},
    async commit() {
      assert.fail('duplicate requests must not commit a second order');
    },
    async rollback() {
      state.rolledBack = true;
    },
    release() {
      state.released = true;
    },
    async query(sql) {
      if (sql.includes('FOR UPDATE')) {
        state.stockQueries += 1;
        return [[{ id: 2, code: 'LGSP001', name: 'Bộ lắp ghép', price: 250000, stock: 4 }]];
      }
      if (sql.includes('INSERT INTO orders')) {
        throw Object.assign(new Error('duplicate key'), { code: 'ER_DUP_ENTRY' });
      }
      throw new Error(`Unexpected connection SQL: ${sql}`);
    },
  };
  const database = {
    getConnection: async () => connection,
    async query(sql, params) {
      if (sql.includes('WHERE user_id = ? AND idempotency_key = ?')) {
        assert.deepEqual(params, [12, idempotencyKey]);
        idempotencyLookups += 1;
        return idempotencyLookups === 1 ? [[]] : [[{ id: 31 }]];
      }
      if (sql.includes('FROM orders o')) {
        return [[{
          id: 31,
          userId: 12,
          customerName: 'Nguyễn An',
          phone: '0901234567',
          address: '12 Nguyễn Huệ',
          total: 500000,
          shippingFee: 0,
          status: 'pending',
        }]];
      }
      if (sql.includes('FROM order_items')) {
        return [[{
          productId: 2,
          code: 'LGSP001',
          name: 'Bộ lắp ghép',
          imageUrl: '/images/lego-tauvutru.jpg',
          quantity: 2,
          unitPrice: 250000,
        }]];
      }
      throw new Error(`Unexpected pool SQL: ${sql}`);
    },
  };

  const order = await create(
    { ...input, userId: 12, idempotencyKey },
    database
  );

  assert.equal(order.id, 31);
  assert.equal(state.stockQueries, 1);
  assert.equal(state.rolledBack, true);
  assert.equal(state.released, true);
});

test('existing idempotency key returns its order before stock checks', async () => {
  const idempotencyKey = 'b6f1d781-cf18-41a1-9ae3-e7c8669898b2';
  const database = {
    async getConnection() {
      assert.fail('an existing request must not start another transaction');
    },
    async query(sql, params) {
      if (sql.includes('WHERE user_id = ? AND idempotency_key = ?')) {
        assert.deepEqual(params, [12, idempotencyKey]);
        return [[{ id: 31 }]];
      }
      if (sql.includes('FROM orders o')) {
        return [[{ id: 31, userId: 12, total: 500000 }]];
      }
      if (sql.includes('FROM order_items')) {
        return [[{ productId: 2, name: 'Bộ lắp ghép', quantity: 2, unitPrice: 250000 }]];
      }
      throw new Error(`Unexpected SQL in idempotency test: ${sql}`);
    },
  };

  const order = await create(
    { ...input, userId: 12, idempotencyKey },
    database
  );

  assert.equal(order.id, 31);
});

test('my orders return database decimal totals as numbers', async () => {
  const database = {
    async query(sql, params) {
      assert.match(sql, /WHERE user_id = \?/);
      assert.deepEqual(params, [12]);
      return [[{ id: 8, total: '350000.00', status: 'pending', createdAt: '2026-12-19' }]];
    },
  };

  const orders = await findByUser(12, database);

  assert.equal(orders[0].total, 350000);
});

test('admin order list includes customer email for receipt delivery', async () => {
  let sqlText;
  const database = {
    async query(sql) {
      sqlText = sql;
      return [[
        {
          id: 9,
          customerName: 'Buyer',
          customerEmail: 'buyer@example.test',
          total: '120000.00',
        },
      ]];
    },
  };

  const orders = await findAllForAdmin(database);

  assert.match(sqlText, /LEFT JOIN users/);
  assert.equal(orders[0].customerEmail, 'buyer@example.test');
  assert.equal(orders[0].total, 120000);
});
