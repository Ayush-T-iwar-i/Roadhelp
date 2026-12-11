import mongoose from 'mongoose';
const schema = new mongoose.Schema({
  user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, unique: true },
  businessName: { type: String, required: true, trim: true, maxlength: 120 },
  categories: [{ type: String, index: true }], // category slugs until ServiceCategory model lands (Phase 3)
  vehicleTypes: [{ type: String, enum: ['motorcycle', 'scooter', 'car', 'suv', 'commercial', 'other'] }],
  baseCharge: { type: Number, min: 0, default: 0 },
  isVerified: { type: Boolean, default: false }, // only an admin may set this
  isOnline: { type: Boolean, default: false },
  isAvailable: { type: Boolean, default: true },
  ratingAvg: { type: Number, default: 0 }, ratingCount: { type: Number, default: 0 },
  location: { type: { type: String, enum: ['Point'], default: 'Point' }, coordinates: { type: [Number], default: undefined } },
  locationUpdatedAt: Date,
  shopAddress: { type: String, maxlength: 200 },
  shopLocation: { lat: Number, lng: Number },
  hours: { open: String, close: String, offDays: [Number] },
  isActive: { type: Boolean, default: true }, // false = the mechanic paused the account
}, { timestamps: true });
schema.index({ location: '2dsphere' });
schema.index({ isVerified: 1, isOnline: 1, isAvailable: 1 });
export const MechanicProfile = mongoose.model('MechanicProfile', schema);
