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

test('Google login creates a customer account and returns no Google subject', async () => {
  let created;
  const controller = createAuthController({
    googleIdentityVerifier: async () => ({
      subject: 'google-subject-1',
      email: 'google@example.test',
      fullName: 'Google Customer',
    }),
    userModel: {
      findByGoogleSubject: async () => undefined,
      findByEmail: async () => undefined,
      createGoogleAccount: async (account) => {
        created = account;
        return {
          id: 45,
          ...account,
          role: 'customer',
          locked: false,
          passwordHash: null,
        };
      },
    },
    tokenSigner: (user) => `token-for-${user.id}`,
  });
  const response = createResponse();

  await controller.google(
    { valid: { body: { idToken: 'verified-google-token' } } },
    response
  );

  assert.equal(created.googleSubject, 'google-subject-1');
  assert.equal(created.passwordHash, undefined);
  assert.equal(response.body.user.email, 'google@example.test');
  assert.equal('googleSubject' in response.body.user, false);
  assert.equal('passwordHash' in response.body.user, false);
  assert.equal(response.body.token, 'token-for-45');
});

test('Google login refuses to auto-link an existing password account', async () => {
  const controller = createAuthController({
    googleIdentityVerifier: async () => ({
      subject: 'google-subject-2',
      email: 'existing@example.test',
      fullName: 'Existing Customer',
    }),
    userModel: {
      findByGoogleSubject: async () => undefined,
      findByEmail: async () => ({ id: 7, email: 'existing@example.test' }),
      createGoogleAccount: async () => {
        throw new Error('must not create');
      },
    },
  });

  await assert.rejects(
    controller.google(
      { valid: { body: { idToken: 'verified-google-token' } } },
      createResponse()
    ),
    (error) => error.status === 409
  );
});
