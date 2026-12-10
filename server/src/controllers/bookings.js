import { Booking, LIVE, statesBefore } from '../models/Booking.js';
import { MechanicProfile } from '../models/MechanicProfile.js';
import { Vehicle } from '../models/Vehicle.js';
import { ApiError } from '../utils/ApiError.js';
import { distanceKm, RADIUS, roundCoord } from '../utils/geo.js';
import { notify } from '../services/notify.js';
import { expirePending } from '../services/expiry.js';
import { emitToUser } from '../sockets/io.js';
import { requestSchema, statusSchema, bookingListSchema } from '../validators/index.js';

const POPULATE = [{ path: 'customer', select: 'name phone' }, { path: 'mechanicUser', select: 'name phone' }, { path: 'mechanic', select: 'businessName' }];
const MSG = { accepted: 'Mechanic ne aapki request accept kar li', rejected: 'Mechanic ne request reject kar di', cancelled: 'Booking cancel ho gayi',
  on_the_way: 'Mechanic aapke paas aane ke liye nikal gaya', arrived: 'Mechanic pahunch gaya', in_progress: 'Service shuru ho gayi', completed: 'Service complete ho gayi' };

// Role-aware view: precise customer location/phone are revealed to the mechanic only after acceptance.
function view(b, uid) {
  const isMech = b.mechanicUser._id.equals(uid);
  const live = LIVE.includes(b.status);
  const [lng, lat] = b.location.coordinates;
  const o = { id: b.id, status: b.status, issue: b.issue, category: b.category, address: b.address, expiresAt: b.expiresAt,
    createdAt: b.createdAt, businessName: b.mechanic?.businessName };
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
async function move(id, partyFilter, to, actorId, extraWhere = {}) {
  const b = await Booking.findOneAndUpdate({ _id: id, ...partyFilter, ...extraWhere, status: { $in: statesBefore(to) } },
    { $set: { status: to }, $push: { history: { status: to, at: new Date() } } }, { new: true }).populate(POPULATE);
  if (!b) {
    if (await Booking.exists({ _id: id, ...partyFilter })) throw new ApiError(409, 'Ab ye action possible nahi (status badal chuka hai ya request expire ho gayi)', 'INVALID_TRANSITION');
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
  const mech = await MechanicProfile.findOne({ _id: d.mechanicId, isVerified: true, isOnline: true, isAvailable: true });
  if (!mech?.location?.coordinates) throw new ApiError(409, 'Mechanic abhi available nahi hai', 'MECHANIC_UNAVAILABLE');
  if (String(mech.user) === req.user.id) throw new ApiError(400, 'Apne aap ko book nahi kar sakte');
  const [mlng, mlat] = mech.location.coordinates;
  if (distanceKm(d.lat, d.lng, mlat, mlng) > RADIUS.MAX_KM) throw new ApiError(400, 'Mechanic 5 km radius ke bahar hai', 'OUT_OF_RANGE');
  if (d.vehicleId && !(await Vehicle.exists({ _id: d.vehicleId, owner: req.user.id, deletedAt: null }))) throw new ApiError(404, 'Vehicle not found');
  const b = await Booking.create({ customer: req.user.id, mechanicUser: mech.user, mechanic: mech._id, vehicle: d.vehicleId, category: d.category,
    issue: d.issue, address: d.address, location: { type: 'Point', coordinates: [d.lng, d.lat] }, expiresAt: new Date(Date.now() + 10 * 60 * 1000),
    history: [{ status: 'pending', at: new Date() }] });
  await notify(mech.user, 'new_request', 'Naya roadside request aaya hai', b.id);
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
  const { status } = statusSchema.parse(req.body);
  out(res, await move(req.params.id, { mechanicUser: req.user._id }, status, req.user._id), req.user._id);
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
