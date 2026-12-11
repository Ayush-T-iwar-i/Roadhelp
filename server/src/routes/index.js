import { Router } from 'express';
import rateLimit from 'express-rate-limit';
import * as auth from '../controllers/auth.js';
import * as mech from '../controllers/mechanics.js';
import * as mp from '../controllers/mechanicProfile.js';
import * as cust from '../controllers/customers.js';
import * as cat from '../controllers/categories.js';
import * as admin from '../controllers/admin.js';
import * as acc from '../controllers/mechanicAccount.js';
import * as chat from '../controllers/chat.js';
import * as bk from '../controllers/bookings.js';
import * as notif from '../controllers/notifications.js';
import { authenticate, requireRole } from '../middleware/auth.js';
const wrap = (fn) => (req, res, next) => Promise.resolve(fn(req, res, next)).catch(next);
const authLimiter = rateLimit({ windowMs: 15 * 60 * 1000, limit: 30, standardHeaders: true, legacyHeaders: false });
// Refresh runs on every page load, so it needs its own, larger limit.
const refreshLimiter = rateLimit({ windowMs: 15 * 60 * 1000, limit: 300, standardHeaders: true, legacyHeaders: false });
const chatLimiter = rateLimit({ windowMs: 60 * 1000, limit: 30, keyGenerator: (req) => req.user.id, standardHeaders: true, legacyHeaders: false });
const staff = requireRole('admin', 'super_admin');
const customer = [authenticate, requireRole('customer')];
const mechanic = [authenticate, requireRole('mechanic')];
const both = [authenticate, requireRole('customer', 'mechanic')];
const r = Router();

r.post('/auth/register', authLimiter, wrap(auth.register));
r.post('/auth/login', authLimiter, wrap(auth.login));
r.post('/auth/verify-email', authLimiter, wrap(auth.verifyEmail));
r.post('/auth/resend-code', authLimiter, wrap(auth.resendCode));
r.post('/auth/refresh', refreshLimiter, wrap(auth.refresh));
r.post('/auth/logout', wrap(auth.logout));
r.get('/auth/me', authenticate, auth.me);

r.get('/categories', wrap(cat.list));
r.post('/categories', authenticate, staff, wrap(cat.create));
r.patch('/categories/:id', authenticate, staff, wrap(cat.update));
r.delete('/categories/:id', authenticate, staff, wrap(cat.remove));

r.get('/customers/profile', ...customer, wrap(cust.getProfile));
r.patch('/customers/profile', ...customer, wrap(cust.updateProfile));
r.get('/customers/vehicles', ...customer, wrap(cust.listVehicles));
r.post('/customers/vehicles', ...customer, wrap(cust.addVehicle));
r.patch('/customers/vehicles/:id', ...customer, wrap(cust.updateVehicle));
r.delete('/customers/vehicles/:id', ...customer, wrap(cust.deleteVehicle));

r.post('/mechanics/profile', ...mechanic, wrap(mech.createProfile));
r.patch('/mechanics/profile', ...mechanic, wrap(mp.updateProfile));
r.patch('/mechanics/availability', ...mechanic, wrap(mech.updateAvailability));
r.patch('/mechanics/location', ...mechanic, wrap(mech.updateLocation));
r.get('/mechanics/stats', ...mechanic, wrap(acc.stats));
r.get('/mechanics/photos', ...mechanic, wrap(acc.myPhotos));
r.put('/mechanics/photos', ...mechanic, wrap(acc.savePhoto));
r.patch('/mechanics/active', ...mechanic, wrap(acc.setActive));
r.patch('/mechanics/contact', ...mechanic, wrap(cust.updateProfile));
r.post('/mechanics/close-account', authLimiter, ...mechanic, wrap(acc.closeAccount));
r.get('/mechanics/:id/photos', authenticate, wrap(acc.photos));
r.get('/mechanics/dashboard', ...mechanic, wrap(mp.dashboard));
r.get('/mechanics/nearby', authenticate, requireRole('customer', 'admin', 'super_admin'), wrap(mech.nearby));
r.get('/mechanics/:id', authenticate, wrap(mp.getById));

// Requests and bookings share one Booking document (a request is a booking in "pending" status)
r.post('/requests', ...customer, wrap(bk.create));
r.get('/requests/my', ...customer, wrap(bk.list));
r.get('/requests/incoming', ...mechanic, wrap(bk.incoming));
r.get('/requests/:id', ...both, wrap(bk.get));
r.post('/requests/:id/accept', ...mechanic, wrap(bk.accept));
r.post('/requests/:id/reject', ...mechanic, wrap(bk.reject));
r.post('/requests/:id/cancel', ...both, wrap(bk.cancel));
r.get('/bookings', ...both, wrap(bk.list));
r.get('/bookings/:id', ...both, wrap(bk.get));
r.patch('/bookings/:id/status', ...mechanic, wrap(bk.setStatus));
r.post('/bookings/:id/review', ...customer, wrap(bk.review));
r.get('/bookings/:id/messages', ...both, wrap(chat.list));
r.post('/bookings/:id/messages', ...both, chatLimiter, wrap(chat.send));
r.get('/bookings/:id/tracking', ...both, wrap(bk.tracking));

r.get('/notifications', authenticate, wrap(notif.list));
r.patch('/notifications/read-all', authenticate, wrap(notif.markAllRead));
r.patch('/notifications/:id/read', authenticate, wrap(notif.markRead));

r.get('/admin/mechanics', authenticate, staff, wrap(admin.listMechanics));
r.patch('/admin/mechanics/:id/verify', authenticate, staff, wrap(admin.verifyMechanic));
r.get('/admin/stats', authenticate, staff, wrap(admin.stats));
r.get('/admin/bookings', authenticate, staff, wrap(admin.listBookings));
r.get('/admin/categories', authenticate, staff, wrap(admin.listCategories));
r.get('/admin/audit', authenticate, staff, wrap(admin.listAudit));
r.get('/admin/users', authenticate, staff, wrap(admin.listUsers));
r.patch('/admin/users/:id/status', authenticate, staff, wrap(admin.setUserStatus));
export default r;
