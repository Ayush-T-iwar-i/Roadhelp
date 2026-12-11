import mongoose from 'mongoose';
const s = new mongoose.Schema({
  user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  kind: { type: String, enum: ['selfie', 'shop'], required: true },
  data: { type: String, required: true }, // small JPEG data URL, resized in the browser
}, { timestamps: true });
s.index({ user: 1, kind: 1 }, { unique: true });
export const Photo = mongoose.model('Photo', s);
