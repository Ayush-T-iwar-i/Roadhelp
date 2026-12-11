import mongoose from 'mongoose';

export const ACTIVE = ['pending', 'accepted', 'on_the_way', 'arrived', 'in_progress'];
export const LIVE = ['accepted', 'on_the_way', 'arrived', 'in_progress'];
export const NEXT = {
  pending: ['accepted', 'rejected', 'cancelled', 'expired'],
  accepted: ['on_the_way', 'cancelled'],
  on_the_way: ['arrived', 'cancelled'],
  arrived: ['in_progress', 'cancelled'],
  in_progress: ['completed'],
};
export const canMove = (from, to) => !!NEXT[from]?.includes(to);
export const statesBefore = (to) => Object.entries(NEXT).filter(([, v]) => v.includes(to)).map(([k]) => k);

const s = new mongoose.Schema({
  customer: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  mechanicUser: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  mechanic: { type: mongoose.Schema.Types.ObjectId, ref: 'MechanicProfile', required: true },
  vehicle: { type: mongoose.Schema.Types.ObjectId, ref: 'Vehicle' },
  category: String,
  issue: { type: String, required: true, maxlength: 500 },
  address: String,
  location: { type: { type: String, enum: ['Point'], default: 'Point' }, coordinates: { type: [Number], required: true } },
  status: {
    type: String,
    enum: ['pending', 'accepted', 'rejected', 'on_the_way', 'arrived', 'in_progress', 'completed', 'cancelled', 'expired', 'disputed'],
    default: 'pending', index: true,
  },
  expiresAt: { type: Date, required: true },
  amount: { type: Number, min: 0 }, // what the mechanic collected
  review: { rating: { type: Number, min: 1, max: 5 }, comment: { type: String, maxlength: 300 }, at: Date },
  history: [{ _id: false, status: String, at: Date }],
}, { timestamps: true });

// Index for the customer's booking history
s.index({ customer: 1, createdAt: -1 }, { name: 'customer_history' });
// DB-level guarantee: a customer can have only ONE active booking
s.index({ customer: 1 }, { name: 'one_active_booking_per_customer', unique: true, partialFilterExpression: { status: { $in: ACTIVE } } });
s.index({ mechanicUser: 1, createdAt: -1 }, { name: 'mechanic_history' });
// DB-level guarantee: a mechanic can work on only ONE accepted job at a time
s.index({ mechanicUser: 1 }, { name: 'one_live_job_per_mechanic', unique: true, partialFilterExpression: { status: { $in: LIVE } } });

export const Booking = mongoose.model('Booking', s);