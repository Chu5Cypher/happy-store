import assert from 'node:assert/strict';
import { test } from 'node:test';
import { supportMessageSchema } from '../src/validators/support.schema.js';

test('support messages trim text and normalize optional topics', () => {
  assert.deepEqual(
    supportMessageSchema.parse({ text: '  Hello shop  ', topic: '  Orders  ' }),
    { text: 'Hello shop', topic: 'Orders' }
  );
  assert.deepEqual(supportMessageSchema.parse({ text: 'Hello shop' }), {
    text: 'Hello shop',
    topic: null,
  });
});

test('support messages reject blank and oversized content', () => {
  assert.equal(supportMessageSchema.safeParse({ text: '  ' }).success, false);
  assert.equal(
    supportMessageSchema.safeParse({ text: 'x'.repeat(4001) }).success,
    false
  );
});
