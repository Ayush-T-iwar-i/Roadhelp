import { MechanicProfile } from '../models/MechanicProfile.js';
import { ApiError } from '../utils/ApiError.js';
import { roundCoord } from '../utils/geo.js';
import { assertCategories } from '../utils/categories.js';
import { mechanicUpdateSchema } from '../validators/index.js';
export async function updateProfile(req, res) {
  const d = mechanicUpdateSchema.parse(req.body);
  await assertCategories(d.categories);
  const p = await MechanicProfile.findOneAndUpdate({ user: req.user.id }, d, { new: true, runValidators: true });
  if (!p) throw new ApiError(404, 'Create your mechanic profile first');
  res.json({ success: true, data: { profile: p } });
}
export async function dashboard(req, res) {
  const p = await MechanicProfile.findOne({ user: req.user.id });
  if (!p) throw new ApiError(404, 'Create your mechanic profile first', 'NO_PROFILE');
  res.json({ success: true, data: { profile: p } });
}
export async function getById(req, res) {
  const p = await MechanicProfile.findById(req.params.id).populate('user', 'name');
  const isStaff = ['admin', 'super_admin'].includes(req.user.role);
  if (!p || (!p.isVerified && !isStaff)) throw new ApiError(404, 'Mechanic not found');
  const [lng, lat] = p.location?.coordinates || [];
  res.json({ success: true, data: { mechanic: {
    id: p._id, name: p.user?.name, businessName: p.businessName, categories: p.categories, vehicleTypes: p.vehicleTypes,
    baseCharge: p.baseCharge, ratingAvg: p.ratingAvg, ratingCount: p.ratingCount, isOnline: p.isOnline,
    approxLocation: lat != null ? { lat: roundCoord(lat), lng: roundCoord(lng) } : null } } });
}
