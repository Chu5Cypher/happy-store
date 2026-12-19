import assert from 'node:assert/strict';
import { test } from 'node:test';
import { signToken, verifyToken } from '../src/utils/token.js';

test('JWT contains only a user subject and role, with a signed expiry', () => {
  process.env.JWT_SECRET = 'test-only-secret-for-unit-tests-not-a-real-key';
  process.env.JWT_EXPIRES_IN = '1d';

  const token = signToken({
    id: 17,
    role: 'customer',
    email: 'person@example.test',
    passwordHash: 'must-not-be-signed',
  });
  const payload = verifyToken(token);

  assert.equal(payload.sub, '17');
  assert.equal(payload.role, 'customer');
  assert.ok(Number.isInteger(payload.exp));
  assert.equal('passwordHash' in payload, false);
  assert.equal('email' in payload, false);
});

test('token operations refuse a missing or too-short signing secret', () => {
  const originalSecret = process.env.JWT_SECRET;
  process.env.JWT_SECRET = 'short';

  assert.throws(() => signToken({ id: 1, role: 'customer' }), /JWT_SECRET/);

  if (originalSecret === undefined) delete process.env.JWT_SECRET;
  else process.env.JWT_SECRET = originalSecret;
});
