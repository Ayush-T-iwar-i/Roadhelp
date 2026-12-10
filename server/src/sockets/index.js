import { Server } from 'socket.io';
import jwt from 'jsonwebtoken';
import { env } from '../config/env.js';
import { User } from '../models/User.js';
import { Booking, LIVE } from '../models/Booking.js';
import { MechanicProfile } from '../models/MechanicProfile.js';
import { isValidCoord } from '../utils/geo.js';
import { setIo } from './io.js';

export function initSockets(httpServer) {
  const io = new Server(httpServer, { cors: { origin: env.origins, credentials: true }, pingInterval: 25000, pingTimeout: 20000 });
  setIo(io);
  io.use(async (socket, next) => {
    try {
      const p = jwt.verify(socket.handshake.auth?.token || '', env.jwtSecret);
      const u = await User.findById(p.sub);
      if (!u || u.status !== 'active') throw new Error('x');
      socket.user = u; next();
    } catch { next(new Error('unauthorized')); }
  });
  io.on('connection', (socket) => {
    socket.join(`user:${socket.user.id}`);
    // Only booking participants can join a booking room, and only while the booking is live.
    socket.on('booking:join', async (bookingId, ack) => {
      const b = await Booking.findOne({ _id: bookingId, status: { $in: LIVE }, $or: [{ customer: socket.user._id }, { mechanicUser: socket.user._id }] }).catch(() => null);
      if (!b) return ack?.({ ok: false });
      socket.join(`booking:${b.id}`); ack?.({ ok: true });
    });
    let last = 0;
    socket.on('mechanic:location', async (msg, ack) => {
      const { bookingId, lat, lng } = msg || {};
      const now = Date.now();
      if (now - last < 2000 || !isValidCoord(lat, lng)) return; // throttle + validate
      const b = await Booking.findOne({ _id: bookingId, mechanicUser: socket.user._id, status: { $in: LIVE } }).catch(() => null);
      if (!b) return ack?.({ ok: false });
      last = now;
      await MechanicProfile.updateOne({ _id: b.mechanic }, { location: { type: 'Point', coordinates: [lng, lat] }, locationUpdatedAt: new Date() });
      socket.to(`booking:${b.id}`).emit('mechanic:location', { bookingId: b.id, lat, lng, at: now });
    });
  });
  return io;
}
