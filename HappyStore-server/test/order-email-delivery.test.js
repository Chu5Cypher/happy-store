import assert from 'node:assert/strict';
import { test } from 'node:test';
import {
  claim,
  claimRetry,
  markFailed,
  markSent,
} from '../src/models/orderEmailDelivery.model.js';

test('email delivery claim uses a unique order key and parameterized insert', async () => {
  const queries = [];
  const database = {
    async query(sql, params) {
      queries.push({ sql, params });
      return [{ affectedRows: 1 }];
    },
  };

  assert.equal(await claim(91, database), true);
  assert.match(queries[0].sql, /INSERT IGNORE INTO order_email_deliveries/);
  assert.deepEqual(queries[0].params, [91]);
});

test('email delivery claim reports an already claimed order', async () => {
  const database = {
    async query() {
      return [{ affectedRows: 0 }];
    },
  };

  assert.equal(await claim(91, database), false);
});

test('manual resend reclaims completed or failed email attempts but not active sends', async () => {
  const queries = [];
  const database = {
    async query(sql, params) {
      queries.push({ sql, params });
      if (sql.startsWith('UPDATE')) return [{ affectedRows: 1 }];
      return [{ affectedRows: 0 }];
    },
  };

  assert.equal(await claimRetry(92, database), true);
  assert.match(queries[0].sql, /status IN \('sent', 'failed'\)/);
  assert.match(queries[0].sql, /error_code = NULL/);
  assert.deepEqual(queries[0].params, [92]);

  const activeSendDb = {
    async query(sql, params) {
      if (sql.startsWith('UPDATE')) return [{ affectedRows: 0 }];
      assert.match(sql, /INSERT IGNORE/);
      assert.deepEqual(params, [93]);
      return [{ affectedRows: 0 }];
    },
  };
  assert.equal(await claimRetry(93, activeSendDb), false);
});

test('email delivery status changes are parameterized and constrain current state', async () => {
  const queries = [];
  const database = {
    async query(sql, params) {
      queries.push({ sql, params });
      return [{ affectedRows: 1 }];
    },
  };

  await markSent(91, database);
  await markFailed(91, 'E'.repeat(120), database);

  assert.match(queries[0].sql, /status = 'sent'/);
  assert.deepEqual(queries[0].params, [91]);
  assert.match(queries[1].sql, /status = 'failed'/);
  assert.equal(queries[1].params[0].length, 100);
  assert.equal(queries[1].params[1], 91);
});
