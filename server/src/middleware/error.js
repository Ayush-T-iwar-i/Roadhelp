import { ZodError } from 'zod';
import { ApiError } from '../utils/ApiError.js';
export const notFound = (req, _res, next) => next(new ApiError(404, 'Route not found', 'NOT_FOUND'));
export function errorHandler(err, _req, res, _next) {
  if (err instanceof ZodError) {
    return res.status(400).json({ success: false, code: 'VALIDATION', message: err.issues[0]?.message || 'Invalid input',
      errors: err.issues.map((i) => ({ field: i.path.join('.'), message: i.message })) });
  }
  if (err.name === 'CastError') return res.status(400).json({ success: false, code: 'BAD_ID', message: 'Invalid id' });
  if (err.code === 11000) return res.status(409).json({ success: false, code: 'DUPLICATE', message: 'Already exists (e.g. aapki ek booking pehle se active hai)' });
  const status = err.status || 500;
  if (status >= 500) console.error(JSON.stringify({ level: 'error', msg: err.message, stack: err.stack }));
  res.status(status).json({ success: false, code: err.code || 'ERROR', message: status >= 500 ? 'Something went wrong. Please try again.' : err.message });
}
