import { randomBytes } from 'node:crypto';
import bcrypt from 'bcryptjs';
import * as User from '../models/user.model.js';
import { HttpError } from '../utils/HttpError.js';
import { signToken } from '../utils/token.js';
import { verifyGoogleIdentity } from '../services/googleIdentity.js';

const SALT_ROUNDS = 10;
const dummyHashPromise = bcrypt.hash(
  randomBytes(32).toString('hex'),
  SALT_ROUNDS
);

function publicUser(user) {
  const {
    passwordHash: _passwordHash,
    googleSubject: _googleSubject,
    locked: _locked,
    ...safeUser
  } = user;
  return safeUser;
}

export function createAuthController({
  userModel = User,
  passwordHasher = bcrypt,
  tokenSigner = signToken,
  googleIdentityVerifier = verifyGoogleIdentity,
} = {}) {
  return {
    async register(req, res) {
      const { fullName, email, password, phone, address } = req.valid.body;
      if (await userModel.findByEmail(email)) {
        throw new HttpError(409, 'Email đã được đăng ký');
      }

      const passwordHash = await passwordHasher.hash(password, SALT_ROUNDS);
      const user = await userModel.create({
        fullName,
        email,
        phone,
        address,
        passwordHash,
      });
      const safeUser = publicUser(user);
      res.status(201).json({ user: safeUser, token: tokenSigner(safeUser) });
    },

    async login(req, res) {
      const { email, password } = req.valid.body;
      const found = await userModel.findByEmail(email);
      const passwordHash = found?.passwordHash ?? (await dummyHashPromise);
      const passwordMatches = await passwordHasher.compare(password, passwordHash);
      if (!found || !passwordMatches || found.locked) {
        throw new HttpError(401, 'Email hoặc mật khẩu không đúng');
      }

      const safeUser = publicUser(found);
      res.json({ user: safeUser, token: tokenSigner(safeUser) });
    },

    async google(req, res) {
      const identity = await googleIdentityVerifier(req.valid.body.idToken);
      let user = await userModel.findByGoogleSubject(identity.subject);

      if (!user) {
        const existingEmail = await userModel.findByEmail(identity.email);
        if (existingEmail) {
          throw new HttpError(
            409,
            'Email này đã có tài khoản. Hãy đăng nhập bằng mật khẩu; không tự động liên kết Google.'
          );
        }

        try {
          user = await userModel.createGoogleAccount({
            fullName: identity.fullName,
            email: identity.email,
            googleSubject: identity.subject,
          });
        } catch (error) {
          if (error.code !== 'ER_DUP_ENTRY') throw error;
          user = await userModel.findByGoogleSubject(identity.subject);
          if (!user) {
            throw new HttpError(
              409,
              'Email này đã được đăng ký. Hãy đăng nhập bằng phương thức hiện có.'
            );
          }
        }
      }

      if (user.locked) {
        throw new HttpError(401, 'Tài khoản không còn hoạt động');
      }

      const safeUser = publicUser(user);
      res.json({ user: safeUser, token: tokenSigner(safeUser) });
    },

    me(req, res) {
      res.json(publicUser(req.user));
    },
  };
}

const authController = createAuthController();

export const register = authController.register;
export const login = authController.login;
export const google = authController.google;
export const me = authController.me;
