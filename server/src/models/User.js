import mongoose from 'mongoose';
const refreshSchema = new mongoose.Schema({ tokenHash: String, expiresAt: Date }, { _id: false });
const userSchema = new mongoose.Schema({
  name: { type: String, required: true, trim: true, maxlength: 80 },
  email: { type: String, required: true, unique: true, lowercase: true, trim: true },
  phone: { type: String, trim: true },
  passwordHash: { type: String, required: true, select: false },
  role: { type: String, enum: ['customer', 'mechanic', 'admin', 'super_admin'], default: 'customer', index: true },
  status: { type: String, enum: ['active', 'suspended'], default: 'active' },
  refreshTokens: { type: [refreshSchema], select: false, default: [] },
  deletedAt: Date,
  // No default on purpose: accounts created before email verification have no value and stay verified.
  emailVerified: Boolean,
  otpHash: { type: String, select: false },
  otpExpiresAt: { type: Date, select: false },
  otpSentAt: { type: Date, select: false },
  otpAttempts: { type: Number, select: false },
}, { timestamps: true });
userSchema.set('toJSON', { transform: (_d, r) => { delete r.passwordHash; delete r.refreshTokens; delete r.otpHash; delete r.otpExpiresAt; delete r.otpSentAt; delete r.otpAttempts; delete r.__v; return r; } });
export const User = mongoose.model('User', userSchema);
