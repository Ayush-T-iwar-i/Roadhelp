import mongoose from 'mongoose';
const s = new mongoose.Schema({
  booking: { type: mongoose.Schema.Types.ObjectId, ref: 'Booking', required: true },
  sender: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  text: { type: String, required: true, maxlength: 500 },
}, { timestamps: true });
s.index({ booking: 1, createdAt: -1 });
export const Message = mongoose.model('Message', s);
