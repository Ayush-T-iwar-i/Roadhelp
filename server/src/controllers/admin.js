import { MechanicProfile } from '../models/MechanicProfile.js';
import { User } from '../models/User.js';
import { ApiError } from '../utils/ApiError.js';
import { audit, AuditLog } from '../models/AuditLog.js';
import { Booking } from '../models/Booking.js';
import { ServiceCategory } from '../models/ServiceCategory.js';
import { verifySchema, userStatusSchema, listQuerySchema, bookingListSchema } from '../validators/index.js';
const skip = (q) => (q.page - 1) * q.limit;
export async function listMechanics(req, res) {
  const q = listQuerySchema.parse(req.query);
  const closed = await User.find({ deletedAt: { $ne: null } }).distinct('_id');
  const filter = { user: { $nin: closed }, ...(q.isVerified && { isVerified: q.isVerified === 'true' }) };
  const [items, total] = await Promise.all([
    MechanicProfile.find(filter).populate('user', 'name email phone status').sort({ createdAt: -1 }).skip(skip(q)).limit(q.limit),
    MechanicProfile.countDocuments(filter)]);
  res.json({ success: true, data: { items, total, page: q.page } });
}
export async function verifyMechanic(req, res) {
  const { isVerified } = verifySchema.parse(req.body);
  const p = await MechanicProfile.findByIdAndUpdate(req.params.id, { isVerified, ...(isVerified ? {} : { isOnline: false }) }, { new: true });
  if (!p) throw new ApiError(404, 'Mechanic not found');
  await audit(req, isVerified ? 'mechanic.verify' : 'mechanic.unverify', 'MechanicProfile', p._id);
  res.json({ success: true, data: { profile: p } });
}
export async function listUsers(req, res) {
  const q = listQuerySchema.parse(req.query);
  const text = q.q && new RegExp(q.q.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i');
  const filter = { deletedAt: null, ...(q.role && { role: q.role }), ...(text && { $or: [{ name: text }, { email: text }, { phone: text }] }) };
  const [items, total] = await Promise.all([User.find(filter).sort({ createdAt: -1 }).skip(skip(q)).limit(q.limit), User.countDocuments(filter)]);
  res.json({ success: true, data: { items, total, page: q.page } });
}
export async function setUserStatus(req, res) {
  const { status } = userStatusSchema.parse(req.body);
  const target = await User.findById(req.params.id);
  if (!target) throw new ApiError(404, 'User not found');
  if (target.id === req.user.id) throw new ApiError(400, 'You cannot change your own status');
  if (['admin', 'super_admin'].includes(target.role) && req.user.role !== 'super_admin') throw new ApiError(403, 'Only super admin can manage admins', 'FORBIDDEN');
  target.status = status;
  if (status === 'suspended') target.refreshTokens = [];
  await target.save();
  if (status === 'suspended') await MechanicProfile.updateOne({ user: target._id }, { isOnline: false });
  await audit(req, `user.${status}`, 'User', target._id);
  res.json({ success: true, data: { user: target } });
}
export async function stats(_req, res) {
  const [roles, statuses, money, pendingVerify, online] = await Promise.all([
    User.aggregate([{ $match: { deletedAt: null } }, { $group: { _id: '$role', n: { $sum: 1 } } }]),
    Booking.aggregate([{ $group: { _id: '$status', n: { $sum: 1 } } }]),
    Booking.aggregate([{ $match: { status: 'completed' } }, { $group: { _id: null, total: { $sum: { $ifNull: ['$amount', 0] } } } }]),
    MechanicProfile.countDocuments({ isVerified: false, isActive: { $ne: false } }),
    MechanicProfile.countDocuments({ isOnline: true }),
  ]);
  const toMap = (rows) => Object.fromEntries(rows.map((r) => [r._id, r.n]));
  res.json({ success: true, data: { roles: toMap(roles), statuses: toMap(statuses), collected: money[0]?.total || 0, pendingVerify, online } });
}
export async function listBookings(req, res) {
  const q = bookingListSchema.parse(req.query);
  const filter = q.status ? { status: q.status } : {};
  const [rows, total] = await Promise.all([
    Booking.find(filter).sort({ createdAt: -1 }).skip((q.page - 1) * q.limit).limit(q.limit)
      .populate('customer', 'name').populate('mechanic', 'businessName'),
    Booking.countDocuments(filter)]);
  const items = rows.map((b) => ({ id: b.id, status: b.status, issue: b.issue, amount: b.amount, rating: b.review?.rating, createdAt: b.createdAt,
    customer: b.customer?.name, shop: b.mechanic?.businessName }));
  res.json({ success: true, data: { items, total, page: q.page } });
}
export const listCategories = async (_req, res) => res.json({ success: true, data: { items: await ServiceCategory.find().sort({ order: 1, name: 1 }) } });
export async function listAudit(req, res) {
  const q = listQuerySchema.parse(req.query);
  const [items, total] = await Promise.all([
    AuditLog.find().sort({ createdAt: -1 }).skip(skip(q)).limit(q.limit).populate('actor', 'name'),
    AuditLog.countDocuments()]);
  res.json({ success: true, data: { items, total, page: q.page } });
}
