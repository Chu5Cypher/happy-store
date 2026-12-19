import assert from 'node:assert/strict';
import { test } from 'node:test';
import { create, findByUser } from '../src/models/order.model.js';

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
      if (sql.includes('FROM orders WHERE id')) {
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
