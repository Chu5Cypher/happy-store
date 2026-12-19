import assert from 'node:assert/strict';
import { test } from 'node:test';
import { adminProvisionSchema } from '../src/validators/admin.schema.js';

test('admin provisioning normalizes email and requires strong password input', () => {
  const valid = adminProvisionSchema.safeParse({
    email: ' ADMIN@HappyStore.test ',
    password: 'LocalAdmin123',
  });
  const invalid = adminProvisionSchema.safeParse({
    email: 'not-an-email',
    password: 'password',
  });

  assert.equal(valid.success, true);
  assert.equal(valid.data.email, 'admin@happystore.test');
  assert.equal(valid.data.fullName, 'Quản trị viên HappyStore');
  assert.equal(invalid.success, false);
});
