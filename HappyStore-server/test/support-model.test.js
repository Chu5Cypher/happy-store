import assert from 'node:assert/strict';
import { test } from 'node:test';
import { createMessage, findMessagesByUser } from '../src/models/support.model.js';

test('support messages use parameterized user and message values', async () => {
  const calls = [];
  const expectedMessage = {
    id: 21,
    userId: 7,
    senderRole: 'customer',
    topic: 'Orders',
    text: 'Need help',
  };
  const database = {
    async query(sql, values) {
      calls.push({ sql, values });
      if (sql.includes('INSERT INTO support_messages')) {
        return [{ insertId: expectedMessage.id }];
      }
      return [[expectedMessage]];
    },
  };

  const saved = await createMessage(
    {
      userId: expectedMessage.userId,
      senderRole: expectedMessage.senderRole,
      topic: expectedMessage.topic,
      text: expectedMessage.text,
    },
    database
  );
  const history = await findMessagesByUser(expectedMessage.userId, database);

  assert.deepEqual(saved, expectedMessage);
  assert.equal(calls[0].values[0], expectedMessage.userId);
  assert.equal(calls[0].values[3], expectedMessage.text);
  assert.match(calls[0].sql, /VALUES \(\?, \?, \?, \?\)/);
  assert.equal(calls[1].values[0], expectedMessage.id);
  assert.equal(calls[2].values[0], expectedMessage.userId);
  assert.deepEqual(history, [expectedMessage]);
});
