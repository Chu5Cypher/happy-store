import assert from 'node:assert/strict';
import { test } from 'node:test';
import { createGoogleIdentityVerifier } from '../src/services/googleIdentity.js';

test('Google identity verifier pins audience and normalizes verified email', async () => {
  let verifiedAudience;
  const verify = createGoogleIdentityVerifier({
    getClientId: () => 'client-id.apps.googleusercontent.com',
    verifyIdToken: async (_idToken, audience) => {
      verifiedAudience = audience;
      return {
        getPayload: () => ({
          sub: 'google-subject',
          email: 'User@Example.test',
          email_verified: true,
          name: 'Google User',
          iss: 'https://accounts.google.com',
        }),
      };
    },
  });

  const identity = await verify('signed-id-token');

  assert.equal(verifiedAudience, 'client-id.apps.googleusercontent.com');
  assert.deepEqual(identity, {
    subject: 'google-subject',
    email: 'user@example.test',
    fullName: 'Google User',
  });
});

test('Google identity verifier rejects unverified emails', async () => {
  const verify = createGoogleIdentityVerifier({
    getClientId: () => 'client-id',
    verifyIdToken: async () => ({
      getPayload: () => ({
        sub: 'google-subject',
        email: 'user@example.test',
        email_verified: false,
        name: 'Google User',
      }),
    }),
  });

  await assert.rejects(
    verify('signed-id-token'),
    (error) => error.status === 401
  );
});

test('Google identity verifier derives a safe display name when profile name is absent', async () => {
  const verify = createGoogleIdentityVerifier({
    getClientId: () => 'client-id',
    verifyIdToken: async () => ({
      getPayload: () => ({
        sub: 'google-subject',
        email: 'user@example.test',
        email_verified: true,
      }),
    }),
  });

  const identity = await verify('signed-id-token');

  assert.equal(identity.fullName, 'user');
});

test('Google identity verifier rejects invalid signatures and missing configuration', async () => {
  const invalidToken = createGoogleIdentityVerifier({
    getClientId: () => 'client-id',
    verifyIdToken: async () => {
      throw new Error('bad signature');
    },
  });
  const unconfigured = createGoogleIdentityVerifier({
    getClientId: () => '',
    verifyIdToken: async () => {
      throw new Error('must not verify');
    },
  });

  await assert.rejects(invalidToken('bad-token'), (error) => error.status === 401);
  await assert.rejects(
    unconfigured('token'),
    (error) =>
      error.status === 503 && error.message.includes('GOOGLE_CLIENT_ID')
  );
});
