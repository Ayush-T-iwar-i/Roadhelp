import { ServiceCategory, slugify } from '../models/ServiceCategory.js';
import { ApiError } from '../utils/ApiError.js';
import { categorySchema, categoryUpdateSchema } from '../validators/index.js';
import { audit } from '../models/AuditLog.js';
export const list = async (_req, res) => {
  const categories = await ServiceCategory.find({ isActive: true }).sort({ order: 1, name: 1 });
  res.json({ success: true, data: { categories } });
};
export const create = async (req, res) => {
  const d = categorySchema.parse(req.body);
  const c = await ServiceCategory.create({ ...d, slug: slugify(d.name) });
  await audit(req, 'category.create', 'ServiceCategory', c._id);
  res.status(201).json({ success: true, data: { category: c } });
};
export const update = async (req, res) => {
  const d = categoryUpdateSchema.parse(req.body);
  if (d.name) d.slug = slugify(d.name);
  const c = await ServiceCategory.findByIdAndUpdate(req.params.id, d, { new: true, runValidators: true });
  if (!c) throw new ApiError(404, 'Category not found');
  await audit(req, 'category.update', 'ServiceCategory', c._id, d);
  res.json({ success: true, data: { category: c } });
};
export const remove = async (req, res) => {
  const c = await ServiceCategory.findByIdAndUpdate(req.params.id, { isActive: false }, { new: true });
  if (!c) throw new ApiError(404, 'Category not found');
  await audit(req, 'category.deactivate', 'ServiceCategory', c._id);
  res.json({ success: true });
};
