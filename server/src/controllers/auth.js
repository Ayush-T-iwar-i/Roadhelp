import crypto from 'node:crypto';
import bcrypt from 'bcrypt';
import jwt from 'jsonwebtoken';
import { env } from '../config/env.js';
import { User } from '../models/User.js';
import { ApiError } from '../utils/ApiError.js';
import { registerSchema, loginSchema } from '../validators/index.js';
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
export async function register(req, res) {
  const d = registerSchema.parse(req.body);
  if (await User.exists({ email: d.email })) throw new ApiError(409, 'Email already registered', 'DUPLICATE');
  const user = await User.create({ ...d, passwordHash: await bcrypt.hash(d.password, 12) });
  res.status(201).json({ success: true, data: { user, accessToken: await issue(user, res) } });
}
export async function login(req, res) {
  const d = loginSchema.parse(req.body);
  const user = await User.findOne({ email: d.email, deletedAt: null }).select('+passwordHash');
  const ok = user && (await bcrypt.compare(d.password, user.passwordHash));
  if (!ok) throw new ApiError(401, 'Incorrect email or password', 'BAD_CREDENTIALS');
  if (user.status !== 'active') throw new ApiError(403, 'Account suspended', 'SUSPENDED');
  res.json({ success: true, data: { user, accessToken: await issue(user, res) } });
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
