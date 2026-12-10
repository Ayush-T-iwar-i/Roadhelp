import { ServiceCategory } from '../models/ServiceCategory.js';
import { ApiError } from './ApiError.js';
export async function assertCategories(slugs = []) {
  const unique = [...new Set(slugs)];
  if (!unique.length) return;
  const n = await ServiceCategory.countDocuments({ slug: { $in: unique }, isActive: true });
  if (n !== unique.length) throw new ApiError(400, 'Unknown or inactive service category', 'BAD_CATEGORY');
}
