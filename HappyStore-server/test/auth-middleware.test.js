import assert from 'node:assert/strict';
import { test } from 'node:test';
import { createRequireAuth, requireRole } from '../src/middlewares/auth.js';

function requestWithToken(authorization) {
  return { headers: { authorization } };
}

test('authentication rejects missing and invalid bearer tokens', async () => {
  const middleware = createRequireAuth({
    findUserById: async () => undefined,
    tokenVerifier: () => {
      throw new Error('invalid token');
    },
  });
  let nextCalled = false;

  await assert.rejects(
    middleware(requestWithToken(undefined), {}, () => {
      nextCalled = true;
    }),
    (error) => error.status === 401
  );
  await assert.rejects(
    middleware(requestWithToken('Bearer invalid'), {}, () => {
      nextCalled = true;
    }),
    (error) => error.status === 401
  );
  assert.equal(nextCalled, false);
});

test('authentication resolves current role from the database, not token claims', async () => {
  const middleware = createRequireAuth({
    findUserById: async (id) => ({
      id,
      role: 'customer',
      locked: false,
    }),
    tokenVerifier: () => ({ sub: '17', role: 'admin' }),
  });
  const req = requestWithToken('Bearer valid');
  let nextCalled = false;

  await middleware(req, {}, () => {
    nextCalled = true;
  });

  assert.equal(nextCalled, true);
  assert.equal(req.user.id, 17);
  assert.equal(req.user.role, 'customer');
});

test('locked users are denied and role middleware returns forbidden', async () => {
  const middleware = createRequireAuth({
    findUserById: async () => ({ id: 17, role: 'customer', locked: true }),
    tokenVerifier: () => ({ sub: '17' }),
  });

  await assert.rejects(
    middleware(requestWithToken('Bearer valid'), {}, () => {}),
    (error) => error.status === 401
  );

  assert.throws(
    () => requireRole('admin')({ user: { role: 'customer' } }, {}, () => {}),
    (error) => error.status === 403
  );
});
