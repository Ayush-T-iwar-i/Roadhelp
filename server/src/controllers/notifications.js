import { Notification } from '../models/Notification.js';
import { ApiError } from '../utils/ApiError.js';
export async function list(req, res) {
  const [items, unread] = await Promise.all([Notification.find({ user: req.user._id }).sort({ createdAt: -1 }).limit(50),
    Notification.countDocuments({ user: req.user._id, readAt: null })]);
  res.json({ success: true, data: { items, unread } });
}
export async function markAllRead(req, res) {
  await Notification.updateMany({ user: req.user._id, readAt: null }, { readAt: new Date() });
  res.json({ success: true });
}
export async function markRead(req, res) {
  const n = await Notification.findOneAndUpdate({ _id: req.params.id, user: req.user._id }, { readAt: new Date() }, { new: true });
  if (!n) throw new ApiError(404, 'Notification not found');
  res.json({ success: true, data: { notification: n } });
}
