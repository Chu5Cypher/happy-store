import { OAuth2Client } from 'google-auth-library';
import { z } from 'zod';
import { HttpError } from '../utils/HttpError.js';

const googleClient = new OAuth2Client();

export function createGoogleIdentityVerifier({
  getClientId = () => process.env.GOOGLE_CLIENT_ID,
  verifyIdToken = (idToken, audience) =>
    googleClient.verifyIdToken({ idToken, audience }),
} = {}) {
  return async function verifyGoogleIdentity(idToken) {
    const audience = getClientId();
    if (!audience) {
      throw new HttpError(
        503,
        'Đăng nhập Google chưa được cấu hình trên máy chủ (thiếu GOOGLE_CLIENT_ID)'
      );
    }

    let payload;
    try {
      const ticket = await verifyIdToken(idToken, audience);
      payload = ticket.getPayload();
    } catch {
      throw new HttpError(401, 'Thông tin đăng nhập Google không hợp lệ');
    }

    const email =
      typeof payload?.email === 'string' ? payload.email.trim().toLowerCase() : '';
    if (
      !payload ||
      typeof payload.sub !== 'string' ||
      !payload.sub ||
      !z.email().safeParse(email).success ||
      payload.email_verified !== true
    ) {
      throw new HttpError(401, 'Google chưa xác minh địa chỉ email này');
    }

    const fullName =
      typeof payload.name === 'string' && payload.name.trim()
        ? payload.name.trim().slice(0, 100)
        : email.split('@')[0].slice(0, 100);

    return {
      subject: payload.sub,
      email,
      fullName,
    };
  };
}

export const verifyGoogleIdentity = createGoogleIdentityVerifier();
