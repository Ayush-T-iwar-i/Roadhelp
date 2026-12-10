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
}, { timestamps: true });
userSchema.set('toJSON', { transform: (_d, r) => { delete r.passwordHash; delete r.refreshTokens; delete r.__v; return r; } });
export const User = mongoose.model('User', userSchema);
