import { Booking } from '../models/Booking.js';
import { notify } from './notify.js';
import { emitToUser } from '../sockets/io.js';
export async function expirePending(extra = {}) {
  const due = await Booking.find({ status: 'pending', expiresAt: { $lte: new Date() }, ...extra }).select('_id');
  for (const { _id } of due) {
    // The status check makes sure each booking is expired and announced only once.
    const b = await Booking.findOneAndUpdate({ _id, status: 'pending' }, { $set: { status: 'expired' }, $push: { history: { status: 'expired', at: new Date() } } }, { new: true });
    if (!b) continue;
    await notify(b.customer, 'booking_expired', 'Your request expired because the mechanic did not respond', b.id);
    for (const u of [b.customer, b.mechanicUser]) emitToUser(u, 'booking:update', { id: b.id, status: 'expired' });
  }
}
