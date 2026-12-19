import assert from 'node:assert/strict';
import { test } from 'node:test';
import { createAuthController } from '../src/controllers/auth.controller.js';

function createResponse() {
  return {
    statusCode: 200,
    body: undefined,
    status(code) {
      this.statusCode = code;
      return this;
    },
    json(payload) {
      this.body = payload;
      return this;
    },
  };
}

test('registration hashes the password and returns no hash or client-selected role', async () => {
  let createdUser;
  const controller = createAuthController({
    userModel: {
      findByEmail: async () => undefined,
      create: async (input) => {
        createdUser = input;
        return {
          id: 21,
          fullName: input.fullName,
          email: input.email,
          role: 'customer',
          passwordHash: input.passwordHash,
        };
      },
    },
    passwordHasher: {
      hash: async (password, rounds) => `bcrypt:${rounds}:${password}`,
    },
    tokenSigner: (user) => `token-for-${user.id}`,
  });
  const response = createResponse();

  await controller.register(
    {
      valid: {
        body: {
          fullName: 'HappyStore User',
          email: 'person@example.test',
          phone: '0909123456',
          address: '',
          password: 'HappyStore123',
          role: 'admin',
        },
      },
    },
    response
  );

  assert.equal(response.statusCode, 201);
  assert.equal(createdUser.passwordHash, 'bcrypt:10:HappyStore123');
  assert.equal('passwordHash' in response.body.user, false);
  assert.equal(response.body.user.role, 'customer');
  assert.equal(response.body.token, 'token-for-21');
});

test('login returns the same unauthorized error for unknown email and bad password', async () => {
  const controller = createAuthController({
    userModel: { findByEmail: async () => undefined },
    passwordHasher: {
      compare: async (_password, hash) => {
        assert.ok(hash.startsWith('$2'));
        return false;
      },
    },
  });

  await assert.rejects(
    controller.login(
      { valid: { body: { email: 'missing@example.test', password: 'incorrect' } } },
      createResponse()
    ),
    (error) =>
      error.status === 401 &&
      error.message === 'Email hoặc mật khẩu không đúng'
  );
});

test('current-user response excludes internal account fields', () => {
  const controller = createAuthController();
  const response = createResponse();

  controller.me(
    {
      user: {
        id: 7,
        fullName: 'HappyStore Admin',
        email: 'admin@example.test',
        role: 'admin',
        locked: false,
        passwordHash: 'never-return-this',
      },
    },
    response
  );

  assert.equal(response.body.id, 7);
  assert.equal('passwordHash' in response.body, false);
  assert.equal('locked' in response.body, false);
});
