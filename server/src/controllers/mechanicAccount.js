import bcrypt from 'bcrypt';
import { MechanicProfile } from '../models/MechanicProfile.js';
import { Photo } from '../models/Photo.js';
import { User } from '../models/User.js';
import { Booking, LIVE } from '../models/Booking.js';
import { notify } from '../services/notify.js';
import { emitToUser } from '../sockets/io.js';
import { ApiError } from '../utils/ApiError.js';
import { photoSchema, activeSchema, closeSchema } from '../validators/index.js';

export async function savePhoto(req, res) {
  const { kind, data } = photoSchema.parse(req.body);
  await Photo.updateOne({ user: req.user._id, kind }, { data }, { upsert: true });
  res.json({ success: true });
}
const photosOf = async (user) => Object.fromEntries((await Photo.find({ user })).map((p) => [p.kind, p.data]));
export const myPhotos = async (req, res) => res.json({ success: true, data: await photosOf(req.user._id) });
export async function photos(req, res) {
  const p = await MechanicProfile.findById(req.params.id);
  const allowed = p && (p.isVerified || ['admin', 'super_admin'].includes(req.user.role));
  if (!allowed) throw new ApiError(404, 'Mechanic not found');
  res.json({ success: true, data: await photosOf(p.user) });
}
export async function stats(req, res) {
  const mine = { mechanicUser: req.user._id };
  const since = new Date(Date.now() - 30 * 864e5);
  const [totals, recent, reviews, received, accepted] = await Promise.all([
    Booking.aggregate([{ $match: { ...mine, status: 'completed' } }, { $group: { _id: null, jobs: { $sum: 1 }, earned: { $sum: { $ifNull: ['$amount', 0] } } } }]),
    Booking.find({ ...mine, status: 'completed', updatedAt: { $gte: since } }).select('amount history'),
    Booking.find({ ...mine, 'review.rating': { $gte: 1 } }).sort({ 'review.at': -1 }).limit(10).populate('customer', 'name'),
    Booking.countDocuments(mine),
    Booking.countDocuments({ ...mine, 'history.status': 'accepted' }),
  ]);
  res.json({ success: true, data: {
    jobs: totals[0]?.jobs || 0, earned: totals[0]?.earned || 0, received, accepted,
    recent: recent.map((b) => ({ at: b.history.find((h) => h.status === 'completed')?.at, amount: b.amount || 0 })),
    reviews: reviews.map((b) => ({ id: b.id, name: b.customer?.name?.split(' ')[0], rating: b.review.rating, comment: b.review.comment })),
  } });
}
export async function setActive(req, res) {
  const { isActive } = activeSchema.parse(req.body);
  const p = await MechanicProfile.findOneAndUpdate({ user: req.user._id }, { isActive, ...(!isActive && { isOnline: false }) }, { new: true });
  if (!p) throw new ApiError(404, 'Create your mechanic profile first');
  res.json({ success: true, data: { profile: p } });
}
export async function closeAccount(req, res) {
  const { password } = closeSchema.parse(req.body);
  const user = await User.findById(req.user._id).select('+passwordHash');
  if (!(await bcrypt.compare(password, user.passwordHash))) throw new ApiError(400, 'Incorrect password', 'BAD_CREDENTIALS');
  if (await Booking.exists({ mechanicUser: user._id, status: { $in: LIVE } })) throw new ApiError(409, 'Finish your current job first', 'MECHANIC_BUSY');
  for (const b of await Booking.find({ mechanicUser: user._id, status: 'pending' })) {
    b.status = 'rejected'; b.history.push({ status: 'rejected', at: new Date() }); await b.save();
    await notify(b.customer, 'booking_rejected', 'The mechanic rejected your request', b.id);
    emitToUser(b.customer, 'booking:update', { id: b.id, status: 'rejected' });
  }
  await MechanicProfile.updateOne({ user: user._id }, { isActive: false, isOnline: false, isVerified: false });
  await Photo.deleteMany({ user: user._id });
  // The email is freed so the person can register again later; booking history is kept.
  await User.updateOne({ _id: user._id }, { deletedAt: new Date(), email: `closed-${user.id}@deleted.invalid`, $unset: { phone: 1 }, refreshTokens: [] });
  res.json({ success: true });
}
