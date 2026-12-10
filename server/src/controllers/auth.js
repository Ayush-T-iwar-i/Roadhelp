import crypto from 'node:crypto';
import bcrypt from 'bcrypt';
import jwt from 'jsonwebtoken';
import { env } from '../config/env.js';
import { User } from '../models/User.js';
import { ApiError } from '../utils/ApiError.js';
import { sendCode, hashCode, MAX_ATTEMPTS } from '../services/otp.js';
import { registerSchema, loginSchema, verifyEmailSchema } from '../validators/index.js';
const REFRESH_DAYS = 7, COOKIE = 'rr_refresh';
const sha = (s) => crypto.createHash('sha256').update(s).digest('hex');
const cookieOpts = () => ({ httpOnly: true, secure: env.nodeEnv === 'production', sameSite: 'strict', path: '/api/v1/auth', maxAge: REFRESH_DAYS * 864e5 });
async function issue(user, res) {
  const accessToken = jwt.sign({ sub: user.id, role: user.role }, env.jwtSecret, { expiresIn: '15m' });
  const refresh = crypto.randomBytes(48).toString('hex');
  await User.updateOne({ _id: user.id }, { $push: { refreshTokens: { $each: [{ tokenHash: sha(refresh), expiresAt: new Date(Date.now() + REFRESH_DAYS * 864e5) }], $slice: -5 } } });
  res.cookie(COOKIE, refresh, cookieOpts());
  return accessToken;
}
const pending = (res, status, email) => res.status(status).json({ success: true, data: { needsVerification: true, email } });

// Finds the account and checks the password. Used by login, verify and resend.
async function checkCredentials({ email, password }, extra = '') {
  const user = await User.findOne({ email, deletedAt: null }).select(`+passwordHash ${extra}`);
  if (!user || !(await bcrypt.compare(password, user.passwordHash))) throw new ApiError(401, 'Incorrect email or password', 'BAD_CREDENTIALS');
  if (user.status !== 'active') throw new ApiError(403, 'Account suspended', 'SUSPENDED');
  return user;
}

export async function register(req, res) {
  const { password, ...d } = registerSchema.parse(req.body);
  const data = { ...d, passwordHash: await bcrypt.hash(password, 12), emailVerified: false };
  let user = await User.findOne({ email: d.email });
  if (user && user.emailVerified !== false) throw new ApiError(409, 'Email already registered', 'DUPLICATE');
  // An unverified sign-up can be repeated. Verifying needs the latest password AND the emailed code.
  if (user) { user.set(data); await user.save(); } else user = await User.create(data);
  await sendCode(user);
  pending(res, 201, user.email);
}
export async function login(req, res) {
  const user = await checkCredentials(loginSchema.parse(req.body));
  if (user.emailVerified === false) {
    await sendCode(user);
    throw new ApiError(403, 'Please verify your email', 'EMAIL_NOT_VERIFIED');
  }
  res.json({ success: true, data: { user, accessToken: await issue(user, res) } });
}
export async function verifyEmail(req, res) {
  const d = verifyEmailSchema.parse(req.body);
  const user = await checkCredentials(d, '+otpHash +otpExpiresAt');
  if (user.emailVerified === false) {
    const counted = await User.updateOne({ _id: user._id, otpAttempts: { $lt: MAX_ATTEMPTS } }, { $inc: { otpAttempts: 1 } });
    if (!counted.modifiedCount) throw new ApiError(400, 'Too many wrong attempts. Request a new code.', 'TOO_MANY_ATTEMPTS');
    if (!user.otpExpiresAt || user.otpExpiresAt < new Date()) throw new ApiError(400, 'The code expired', 'CODE_EXPIRED');
    if (user.otpHash !== hashCode(user.id, d.code)) throw new ApiError(400, 'Wrong code', 'BAD_CODE');
    await User.updateOne({ _id: user._id }, { $set: { emailVerified: true }, $unset: { otpHash: 1, otpExpiresAt: 1, otpSentAt: 1, otpAttempts: 1 } });
    user.emailVerified = true;
  }
  res.json({ success: true, data: { user, accessToken: await issue(user, res) } });
}
export async function resendCode(req, res) {
  const user = await checkCredentials(loginSchema.parse(req.body));
  if (user.emailVerified === false && !(await sendCode(user))) throw new ApiError(400, 'Please wait a minute before asking again', 'COOLDOWN');
  res.json({ success: true });
}
export async function refresh(req, res) {
  const token = req.cookies?.[COOKIE];
  if (!token) throw new ApiError(401, 'No session', 'UNAUTHENTICATED');
  const h = sha(token);
  const user = await User.findOneAndUpdate({ refreshTokens: { $elemMatch: { tokenHash: h, expiresAt: { $gt: new Date() } } } }, { $pull: { refreshTokens: { tokenHash: h } } }); // rotation: old token is consumed atomically
  if (!user || user.status !== 'active') { res.clearCookie(COOKIE, cookieOpts()); throw new ApiError(401, 'Session expired', 'TOKEN_INVALID'); }
  res.json({ success: true, data: { accessToken: await issue(user, res) } });
}
export async function logout(req, res) {
  const token = req.cookies?.[COOKIE];
  if (token) await User.updateOne({ 'refreshTokens.tokenHash': sha(token) }, { $pull: { refreshTokens: { tokenHash: sha(token) } } });
  res.clearCookie(COOKIE, cookieOpts()); res.json({ success: true });
}
export const me = (req, res) => res.json({ success: true, data: { user: req.user } });
