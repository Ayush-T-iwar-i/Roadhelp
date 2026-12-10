import { Booking } from '../models/Booking.js';
export const expirePending = (extra = {}) =>
  Booking.updateMany({ status: 'pending', expiresAt: { $lte: new Date() }, ...extra }, { $set: { status: 'expired' }, $push: { history: { status: 'expired', at: new Date() } } });
