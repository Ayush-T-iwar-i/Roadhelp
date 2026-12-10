import { User } from '../models/User.js';
import { Vehicle } from '../models/Vehicle.js';
import { ApiError } from '../utils/ApiError.js';
import { customerProfileSchema, vehicleSchema, vehicleUpdateSchema } from '../validators/index.js';
export const getProfile = (req, res) => res.json({ success: true, data: { user: req.user } });
export const updateProfile = async (req, res) => {
  const d = customerProfileSchema.parse(req.body);
  const user = await User.findByIdAndUpdate(req.user.id, d, { new: true, runValidators: true });
  res.json({ success: true, data: { user } });
};
export const listVehicles = async (req, res) => {
  const vehicles = await Vehicle.find({ owner: req.user.id, deletedAt: null }).sort({ createdAt: -1 });
  res.json({ success: true, data: { vehicles } });
};
export const addVehicle = async (req, res) => {
  const d = vehicleSchema.parse(req.body);
  if ((await Vehicle.countDocuments({ owner: req.user.id, deletedAt: null })) >= 10) throw new ApiError(400, 'Maximum 10 vehicles allowed', 'LIMIT');
  const vehicle = await Vehicle.create({ ...d, owner: req.user.id });
  res.status(201).json({ success: true, data: { vehicle } });
};
export const updateVehicle = async (req, res) => {
  const d = vehicleUpdateSchema.parse(req.body);
  const vehicle = await Vehicle.findOneAndUpdate({ _id: req.params.id, owner: req.user.id, deletedAt: null }, d, { new: true, runValidators: true });
  if (!vehicle) throw new ApiError(404, 'Vehicle not found');
  res.json({ success: true, data: { vehicle } });
};
export const deleteVehicle = async (req, res) => {
  const v = await Vehicle.findOneAndUpdate({ _id: req.params.id, owner: req.user.id, deletedAt: null }, { deletedAt: new Date() });
  if (!v) throw new ApiError(404, 'Vehicle not found');
  res.json({ success: true });
};
