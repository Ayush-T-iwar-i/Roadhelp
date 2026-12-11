import { z } from 'zod';
import { Message } from '../models/Message.js';
import { Booking, LIVE } from '../models/Booking.js';
import { emitToUser } from '../sockets/io.js';
import { ApiError } from '../utils/ApiError.js';

const schema = z.object({ text: z.string().trim().min(1).max(500) }).strict();
// Only the two people on a booking can read or write its chat.
async function myBooking(req) {
  const b = await Booking.findOne({ _id: req.params.id, $or: [{ customer: req.user._id }, { mechanicUser: req.user._id }] });
  if (!b) throw new ApiError(404, 'Booking not found');
  return b;
}
export async function list(req, res) {
  const b = await myBooking(req);
  const items = await Message.find({ booking: b._id }).sort({ createdAt: -1 }).limit(100);
  res.json({ success: true, data: { items: items.reverse() } });
}
export async function send(req, res) {
  const { text } = schema.parse(req.body);
  const b = await myBooking(req);
  if (!LIVE.includes(b.status)) throw new ApiError(409, 'Chat is closed for this booking', 'CHAT_CLOSED');
  const message = await Message.create({ booking: b._id, sender: req.user._id, text });
  for (const u of [b.customer, b.mechanicUser]) emitToUser(u, 'chat:message', { bookingId: b.id, message });
  res.status(201).json({ success: true, data: { message } });
}
