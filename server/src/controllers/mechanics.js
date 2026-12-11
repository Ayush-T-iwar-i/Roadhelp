import { MechanicProfile } from '../models/MechanicProfile.js';
import { Booking, LIVE } from '../models/Booking.js';
import { ApiError } from '../utils/ApiError.js';
import { assertCategories } from '../utils/categories.js';
import { clampRadiusKm, distanceKm, roundCoord } from '../utils/geo.js';
import { mechanicProfileSchema, locationSchema, availabilitySchema, nearbyQuerySchema } from '../validators/index.js';
const STALE_MS = 5 * 60 * 1000, MIN_UPDATE_MS = 2000;
export async function createProfile(req, res) {
  const d = mechanicProfileSchema.parse(req.body);
  await assertCategories(d.categories);
  if (await MechanicProfile.exists({ user: req.user.id })) throw new ApiError(409, 'Profile already exists', 'DUPLICATE');
  const profile = await MechanicProfile.create({ ...d, user: req.user.id, isVerified: false });
  res.status(201).json({ success: true, data: { profile } });
}
export async function updateLocation(req, res) {
  const { lat, lng } = locationSchema.parse(req.body);
  const p = await MechanicProfile.findOne({ user: req.user.id });
  if (!p) throw new ApiError(404, 'Create your mechanic profile first');
  if (!p.isOnline) throw new ApiError(409, 'Go online before sharing location', 'OFFLINE');
  if (p.locationUpdatedAt && Date.now() - p.locationUpdatedAt < MIN_UPDATE_MS) throw new ApiError(429, 'Location updates too frequent', 'THROTTLED');
  p.location = { type: 'Point', coordinates: [lng, lat] }; p.locationUpdatedAt = new Date(); await p.save();
  res.json({ success: true });
}
export async function updateAvailability(req, res) {
  const d = availabilitySchema.parse(req.body);
  if (d.isOnline && (await MechanicProfile.exists({ user: req.user.id, isActive: false }))) throw new ApiError(409, 'Activate your account first', 'ACCOUNT_INACTIVE');
  const p = await MechanicProfile.findOneAndUpdate({ user: req.user.id }, d, { new: true });
  if (!p) throw new ApiError(404, 'Create your mechanic profile first');
  res.json({ success: true, data: { profile: p } });
}
export async function nearby(req, res) {
  const q = nearbyQuerySchema.parse(req.query);
  const radiusKm = clampRadiusKm(q.radiusKm);
  const match = { isActive: { $ne: false }, isVerified: true, isOnline: true, isAvailable: true, locationUpdatedAt: { $gte: new Date(Date.now() - STALE_MS) } };
  if (q.category) match.categories = q.category;
  if (q.vehicleType) match.vehicleTypes = q.vehicleType;
  match.user = { $nin: await Booking.distinct('mechanicUser', { status: { $in: LIVE } }) }; // hide busy mechanics
  const rows = await MechanicProfile.aggregate([
    { $geoNear: { near: { type: 'Point', coordinates: [q.lng, q.lat] }, distanceField: 'distM', maxDistance: radiusKm * 1000 + 200, spherical: true, query: match } },
    { $limit: 50 },
  ]);
  // Distance and range use the rounded position only, so the exact position cannot be worked out.
  const data = rows.map((r) => {
    const approxLocation = { lat: roundCoord(r.location.coordinates[1]), lng: roundCoord(r.location.coordinates[0]) };
    return { id: r._id, businessName: r.businessName, categories: r.categories, baseCharge: r.baseCharge, hours: r.hours, shopAddress: r.shopAddress, ratingAvg: r.ratingAvg,
      ratingCount: r.ratingCount, distanceKm: Math.round(distanceKm(q.lat, q.lng, approxLocation.lat, approxLocation.lng) * 10) / 10, approxLocation };
  }).filter((m) => m.distanceKm <= radiusKm).sort((a, b) => a.distanceKm - b.distanceKm);
  res.json({ success: true, data: { radiusKm, count: data.length, mechanics: data } });
}
