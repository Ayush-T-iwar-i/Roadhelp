import { Booking, LIVE, statesBefore } from '../models/Booking.js';
import { MechanicProfile } from '../models/MechanicProfile.js';
import { Vehicle } from '../models/Vehicle.js';
import { ApiError } from '../utils/ApiError.js';
import { distanceKm, RADIUS, roundCoord } from '../utils/geo.js';
import { notify } from '../services/notify.js';
import { expirePending } from '../services/expiry.js';
import { emitToUser } from '../sockets/io.js';
import { requestSchema, statusSchema, bookingListSchema, reviewSchema } from '../validators/index.js';

const POPULATE = [{ path: 'customer', select: 'name phone' }, { path: 'mechanicUser', select: 'name phone' }, { path: 'mechanic', select: 'businessName' }, { path: 'vehicle', select: 'type manufacturer model registrationNumber fuelType' }];
const MSG = { accepted: 'The mechanic accepted your request', rejected: 'The mechanic rejected your request', cancelled: 'The booking was cancelled',
  on_the_way: 'The mechanic is on the way', arrived: 'The mechanic has arrived', in_progress: 'The service has started', completed: 'The service is complete' };

// Role-aware view: precise customer location/phone are revealed to the mechanic only after acceptance.
function view(b, uid) {
  const isMech = b.mechanicUser._id.equals(uid);
  const live = LIVE.includes(b.status);
  const [lng, lat] = b.location.coordinates;
  const o = { id: b.id, status: b.status, issue: b.issue, category: b.category, ...((!isMech || live) && { address: b.address }), expiresAt: b.expiresAt,
    createdAt: b.createdAt, businessName: b.mechanic?.businessName };
  if (b.amount != null) o.amount = b.amount;
  if (b.review?.rating) o.review = { rating: b.review.rating, comment: b.review.comment };
  if (b.vehicle) {
    const v = b.vehicle; // the registration number is shared only while the job is live
    o.vehicle = { type: v.type, manufacturer: v.manufacturer, model: v.model, fuelType: v.fuelType, ...((!isMech || live) && { registrationNumber: v.registrationNumber }) };
  }
  if (isMech) {
    o.customer = { name: b.customer.name, ...(live && { phone: b.customer.phone }) };
    o.location = live ? { lat, lng } : { lat: roundCoord(lat), lng: roundCoord(lng) };
  } else {
    o.mechanic = { name: b.mechanicUser.name, ...(live && { phone: b.mechanicUser.phone }) };
    o.location = { lat, lng };
  }
  return o;
}
const party = (id) => ({ $or: [{ customer: id }, { mechanicUser: id }] });
const load = (id, uid) => Booking.findOne({ _id: id, ...party(uid) }).populate(POPULATE);

// Atomic transition: the DB update itself checks the current status, so two actors can never both succeed.
async function move(id, partyFilter, to, actorId, extraWhere = {}, extraSet = {}) {
  let b;
  try {
    b = await Booking.findOneAndUpdate({ _id: id, ...partyFilter, ...extraWhere, status: { $in: statesBefore(to) } },
      { $set: { status: to, ...extraSet }, $push: { history: { status: to, at: new Date() } } }, { new: true }).populate(POPULATE);
  } catch (e) {
    if (e.code === 11000) throw new ApiError(409, 'Finish your current job before accepting another', 'MECHANIC_BUSY');
    throw e;
  }
  if (!b) {
    if (await Booking.exists({ _id: id, ...partyFilter })) throw new ApiError(409, 'This action is no longer possible (the status changed or the request expired)', 'INVALID_TRANSITION');
    throw new ApiError(404, 'Booking not found');
  }
  const other = b.customer._id.equals(actorId) ? b.mechanicUser._id : b.customer._id;
  await notify(other, `booking_${to}`, MSG[to], b.id);
  for (const u of [b.customer._id, b.mechanicUser._id]) emitToUser(u, 'booking:update', { id: b.id, status: to });
  return b;
}
const out = (res, b, uid) => res.json({ success: true, data: { booking: view(b, uid) } });

export async function create(req, res) {
  const d = requestSchema.parse(req.body);
  await expirePending({ customer: req.user._id });
  const mech = await MechanicProfile.findOne({ _id: d.mechanicId, isVerified: true, isOnline: true, isAvailable: true, isActive: { $ne: false } });
  if (!mech?.location?.coordinates) throw new ApiError(409, 'This mechanic is not available right now', 'MECHANIC_UNAVAILABLE');
  if (String(mech.user) === req.user.id) throw new ApiError(400, 'You cannot book yourself', 'SELF_BOOKING');
  if (await Booking.exists({ mechanicUser: mech.user, status: { $in: LIVE } })) throw new ApiError(409, 'This mechanic is busy with another job', 'MECHANIC_UNAVAILABLE');
  const [mlng, mlat] = mech.location.coordinates;
  if (distanceKm(d.lat, d.lng, roundCoord(mlat), roundCoord(mlng)) > RADIUS.MAX_KM) throw new ApiError(400, 'The mechanic is outside the 5 km radius', 'OUT_OF_RANGE');
  if (d.vehicleId && !(await Vehicle.exists({ _id: d.vehicleId, owner: req.user.id, deletedAt: null }))) throw new ApiError(404, 'Vehicle not found');
  const b = await Booking.create({ customer: req.user.id, mechanicUser: mech.user, mechanic: mech._id, vehicle: d.vehicleId, category: d.category,
    issue: d.issue, address: d.address, location: { type: 'Point', coordinates: [d.lng, d.lat] }, expiresAt: new Date(Date.now() + 10 * 60 * 1000),
    history: [{ status: 'pending', at: new Date() }] }).catch((e) => {
      if (e.code === 11000) throw new ApiError(409, 'You already have an active booking', 'ACTIVE_BOOKING');
      throw e;
    });
  await notify(mech.user, 'new_request', 'You have a new roadside request', b.id);
  emitToUser(mech.user, 'booking:update', { id: b.id, status: 'pending' });
  res.status(201); out(res, await load(b.id, req.user.id), req.user._id);
}
export async function list(req, res) {
  const q = bookingListSchema.parse(req.query);
  const filter = { [req.user.role === 'mechanic' ? 'mechanicUser' : 'customer']: req.user._id, ...(q.status && { status: q.status }) };
  const [rows, total] = await Promise.all([Booking.find(filter).sort({ createdAt: -1 }).skip((q.page - 1) * q.limit).limit(q.limit).populate(POPULATE), Booking.countDocuments(filter)]);
  res.json({ success: true, data: { items: rows.map((b) => view(b, req.user._id)), total, page: q.page } });
}
export async function incoming(req, res) {
  const rows = await Booking.find({ mechanicUser: req.user._id, status: 'pending', expiresAt: { $gt: new Date() } }).sort({ createdAt: -1 }).limit(50).populate(POPULATE);
  res.json({ success: true, data: { items: rows.map((b) => view(b, req.user._id)) } });
}
export async function get(req, res) {
  const b = await load(req.params.id, req.user._id);
  if (!b) throw new ApiError(404, 'Booking not found');
  out(res, b, req.user._id);
}
export const accept = async (req, res) => out(res, await move(req.params.id, { mechanicUser: req.user._id }, 'accepted', req.user._id, { expiresAt: { $gt: new Date() } }), req.user._id);
export const reject = async (req, res) => out(res, await move(req.params.id, { mechanicUser: req.user._id }, 'rejected', req.user._id), req.user._id);
export const cancel = async (req, res) => out(res, await move(req.params.id, party(req.user._id), 'cancelled', req.user._id), req.user._id);
export async function setStatus(req, res) {
  const { status, amount } = statusSchema.parse(req.body);
  out(res, await move(req.params.id, { mechanicUser: req.user._id }, status, req.user._id, {}, status === 'completed' && amount != null ? { amount } : {}), req.user._id);
}
export async function review(req, res) {
  const d = reviewSchema.parse(req.body);
  // One review per completed booking, enforced by the update filter itself.
  const b = await Booking.findOneAndUpdate({ _id: req.params.id, customer: req.user._id, status: 'completed', 'review.rating': null },
    { $set: { review: { ...d, at: new Date() } } }, { new: true });
  if (!b) throw new ApiError(409, 'This booking cannot be reviewed', 'REVIEW_NOT_ALLOWED');
  const [stats] = await Booking.aggregate([{ $match: { mechanic: b.mechanic, 'review.rating': { $gte: 1 } } },
    { $group: { _id: null, avg: { $avg: '$review.rating' }, count: { $sum: 1 } } }]);
  await MechanicProfile.updateOne({ _id: b.mechanic }, { ratingAvg: stats.avg, ratingCount: stats.count });
  out(res, await load(b.id, req.user._id), req.user._id);
}
export async function tracking(req, res) {
  const b = await Booking.findOne({ _id: req.params.id, ...party(req.user._id) });
  if (!b) throw new ApiError(404, 'Booking not found');
  if (!LIVE.includes(b.status)) throw new ApiError(409, 'Tracking is not active for this booking', 'TRACKING_INACTIVE');
  const m = await MechanicProfile.findById(b.mechanic);
  const [clng, clat] = b.location.coordinates;
  const mc = m?.location?.coordinates;
  res.json({ success: true, data: { status: b.status, customerLocation: { lat: clat, lng: clng },
    mechanicLocation: mc ? { lat: mc[1], lng: mc[0], at: m.locationUpdatedAt } : null } });
}
