import { Notification } from '../models/Notification.js';
import { emitToUser } from '../sockets/io.js';
export async function notify(userId, type, message, bookingId) {
  try {
    const n = await Notification.create({ user: userId, type, message, booking: bookingId });
    emitToUser(userId, 'notification', { id: n.id, type, message, bookingId });
  } catch (e) { console.error(JSON.stringify({ level: 'error', msg: 'notify failed', err: e.message })); }
}
