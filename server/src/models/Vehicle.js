import mongoose from 'mongoose';
const s = new mongoose.Schema({
  owner: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
  type: { type: String, enum: ['motorcycle', 'scooter', 'car', 'suv', 'commercial', 'other'], required: true },
  manufacturer: { type: String, required: true, trim: true, maxlength: 60 },
  model: { type: String, required: true, trim: true, maxlength: 60 },
  registrationNumber: { type: String, trim: true, uppercase: true, maxlength: 20 },
  fuelType: { type: String, enum: ['petrol', 'diesel', 'cng', 'electric', 'hybrid', 'other'], default: 'petrol' },
  notes: { type: String, maxlength: 300 },
  deletedAt: Date,
}, { timestamps: true });
export const Vehicle = mongoose.model('Vehicle', s);
