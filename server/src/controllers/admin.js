import { MechanicProfile } from '../models/MechanicProfile.js';
import { User } from '../models/User.js';
import { ApiError } from '../utils/ApiError.js';
import { audit } from '../models/AuditLog.js';
import { verifySchema, userStatusSchema, listQuerySchema } from '../validators/index.js';
const skip = (q) => (q.page - 1) * q.limit;
export async function listMechanics(req, res) {
  const q = listQuerySchema.parse(req.query);
  const filter = q.isVerified ? { isVerified: q.isVerified === 'true' } : {};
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
  const filter = q.role ? { role: q.role } : {};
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
