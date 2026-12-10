import crypto from 'node:crypto';
import { env } from '../config/env.js';
import { User } from '../models/User.js';
import { ApiError } from '../utils/ApiError.js';
import { sendOtpMail } from './mailer.js';

const VALID_MS = 10 * 60 * 1000, RESEND_MS = 60 * 1000;
export const MAX_ATTEMPTS = 5;
export const hashCode = (userId, code) => crypto.createHmac('sha256', env.jwtSecret).update(`${userId}:${code}`).digest('hex');

// Returns false when a code was already sent less than a minute ago.
export async function sendCode(user) {
  const code = String(crypto.randomInt(100000, 1000000));
  const now = Date.now();
  const res = await User.updateOne(
    { _id: user._id, $or: [{ otpSentAt: null }, { otpSentAt: { $lt: new Date(now - RESEND_MS) } }] },
    { otpHash: hashCode(user.id, code), otpExpiresAt: new Date(now + VALID_MS), otpSentAt: new Date(now), otpAttempts: 0 });
  if (!res.modifiedCount) return false;
  try {
    await sendOtpMail(user.email, user.name, code);
  } catch (e) {
    console.error(JSON.stringify({ level: 'error', msg: 'verification mail failed', err: e.message }));
    await User.updateOne({ _id: user._id }, { $unset: { otpSentAt: 1 } });
    throw new ApiError(503, 'Could not send the verification email', 'MAIL_FAILED');
  }
  return true;
}
