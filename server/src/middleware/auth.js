import jwt from 'jsonwebtoken';
import { env } from '../config/env.js';
import { User } from '../models/User.js';
import { ApiError } from '../utils/ApiError.js';
export async function authenticate(req, _res, next) {
  try {
    const h = req.headers.authorization || '';
    if (!h.startsWith('Bearer ')) throw new ApiError(401, 'Please log in', 'UNAUTHENTICATED');
    let payload;
    try { payload = jwt.verify(h.slice(7), env.jwtSecret); }
    catch (e) { throw new ApiError(401, e.name === 'TokenExpiredError' ? 'Session expired' : 'Invalid token', 'TOKEN_INVALID'); }
    const user = await User.findById(payload.sub); // role always comes from DB, never from the client
    if (!user || user.deletedAt) throw new ApiError(401, 'Account not found', 'UNAUTHENTICATED');
    if (user.status !== 'active') throw new ApiError(403, 'Account suspended', 'SUSPENDED');
    req.user = user; next();
  } catch (e) { next(e); }
}
export const requireRole = (...roles) => (req, _res, next) =>
  roles.includes(req.user?.role) ? next() : next(new ApiError(403, 'Not allowed', 'FORBIDDEN'));
