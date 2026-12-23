import assert from 'node:assert/strict';
import { test } from 'node:test';
import {
  googleLoginSchema,
  loginSchema,
  registerSchema,
} from '../src/validators/auth.schema.js';

test('registration normalizes email and validates HappyStore contact fields', () => {
  const result = registerSchema.safeParse({
    fullName: '  Nguyễn Minh Anh ',
    email: '  USER@Example.test ',
    phone: '0909123456',
    address: '12 Nguyễn Huệ',
    password: 'HappyStore123',
  });

  assert.equal(result.success, true);
  assert.equal(result.data.fullName, 'Nguyễn Minh Anh');
  assert.equal(result.data.email, 'user@example.test');
});

test('registration rejects weak passwords and malformed contact data', () => {
  const result = registerSchema.safeParse({
    fullName: 'A',
    email: 'not-an-email',
    phone: '123',
    password: '12345678',
  });

  assert.equal(result.success, false);
  assert.ok(result.error.issues.length >= 4);
});

test('login normalizes email and requires a password', () => {
  const valid = loginSchema.safeParse({
    email: 'USER@Example.test',
    password: 'anything',
  });
  const invalid = loginSchema.safeParse({
    email: 'USER@Example.test',
    password: '',
  });

  assert.equal(valid.success, true);
  assert.equal(valid.data.email, 'user@example.test');
  assert.equal(invalid.success, false);
});

test('Google login accepts only a bounded non-empty ID token', () => {
  assert.equal(googleLoginSchema.safeParse({ idToken: 'signed-token' }).success, true);
  assert.equal(googleLoginSchema.safeParse({ idToken: '' }).success, false);
  assert.equal(googleLoginSchema.safeParse({ idToken: 'x'.repeat(8193) }).success, false);
});
