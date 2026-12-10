import mongoose from 'mongoose';
const s = new mongoose.Schema({
  actor: { type: mongoose.Schema.Types.ObjectId, ref: 'User', index: true },
  action: { type: String, required: true, index: true },
  targetType: String, targetId: mongoose.Schema.Types.ObjectId, meta: Object,
}, { timestamps: true });
export const AuditLog = mongoose.model('AuditLog', s);
export const audit = (req, action, targetType, targetId, meta) =>
  AuditLog.create({ actor: req.user.id, action, targetType, targetId, meta });
