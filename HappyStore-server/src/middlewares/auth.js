import * as User from '../models/user.model.js';
import { HttpError } from '../utils/HttpError.js';
import { verifyToken } from '../utils/token.js';

export function createRequireAuth({
  findUserById = User.findById,
  tokenVerifier = verifyToken,
} = {}) {
  return async function requireAuth(req, _res, next) {
    const header = req.headers.authorization || '';
    const [scheme, token, extra] = header.split(' ');
    if (scheme !== 'Bearer' || !token || extra) {
      throw new HttpError(401, 'Bạn cần đăng nhập');
    }

    let payload;
    try {
      payload = tokenVerifier(token);
    } catch {
      throw new HttpError(401, 'Phiên đăng nhập không hợp lệ hoặc đã hết hạn');
    }
    if (
      !payload ||
      typeof payload !== 'object' ||
      typeof payload.sub !== 'string' ||
      !/^[1-9]\d*$/.test(payload.sub)
    ) {
      throw new HttpError(401, 'Phiên đăng nhập không hợp lệ hoặc đã hết hạn');
    }

    const user = await findUserById(Number(payload.sub));
    if (!user || user.locked) {
      throw new HttpError(401, 'Tài khoản không còn hoạt động');
    }

    req.user = user;
    next();
  };
}

export const requireAuth = createRequireAuth();

export const requireRole = (...roles) => (req, _res, next) => {
  if (!req.user || !roles.includes(req.user.role)) {
    throw new HttpError(403, 'Bạn không có quyền thực hiện thao tác này');
  }
  next();
};
