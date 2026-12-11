import { z } from 'zod';
const lat = z.coerce.number().min(-90).max(90), lng = z.coerce.number().min(-180).max(180);
export const registerSchema = z.object({
  name: z.string().trim().min(2).max(80), email: z.string().trim().toLowerCase().email(),
  password: z.string().min(8).max(72).regex(/[A-Za-z]/, 'Needs a letter').regex(/\d/, 'Needs a number'),
  phone: z.string().trim().regex(/^[+\d][\d\s-]{7,15}$/, 'Invalid phone').optional(),
  role: z.enum(['customer', 'mechanic']).default('customer'), // admin roles can never self-register
}).strict();
export const loginSchema = z.object({ email: z.string().trim().toLowerCase().email(), password: z.string().min(1).max(72) }).strict();
export const verifyEmailSchema = loginSchema.extend({ code: z.string().trim().regex(/^\d{6}$/, 'Enter the 6-digit code') });
export const mechanicProfileSchema = z.object({
  businessName: z.string().trim().min(2).max(120), categories: z.array(z.string().trim().max(50)).max(15).default([]),
  vehicleTypes: z.array(z.enum(['motorcycle', 'scooter', 'car', 'suv', 'commercial', 'other'])).default([]),
  baseCharge: z.number().min(0).max(100000).default(0),
  shopAddress: z.string().trim().max(200).optional(),
  shopLocation: z.object({ lat: z.number().min(-90).max(90), lng: z.number().min(-180).max(180) }).optional(),
  hours: z.object({ open: z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/), close: z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/), offDays: z.array(z.number().int().min(0).max(6)).max(7) }).optional(),
}).strict();
export const locationSchema = z.object({ lat, lng }).strict();
export const photoSchema = z.object({ kind: z.enum(['selfie', 'shop']), data: z.string().max(500000).regex(/^data:image\/jpeg;base64,\/9j\/[A-Za-z0-9+/=]+$/, 'Only JPEG photos are allowed') }).strict();
export const activeSchema = z.object({ isActive: z.boolean() }).strict();
export const closeSchema = z.object({ password: z.string().min(1).max(72) }).strict();
export const availabilitySchema = z.object({ isOnline: z.boolean().optional(), isAvailable: z.boolean().optional() }).strict();
export const nearbyQuerySchema = z.object({ lat, lng, radiusKm: z.coerce.number().optional(), category: z.string().trim().max(50).optional(),
  vehicleType: z.enum(['motorcycle', 'scooter', 'car', 'suv', 'commercial', 'other']).optional() });
export const categorySchema = z.object({ name: z.string().trim().min(2).max(60), icon: z.string().trim().max(30).optional(), order: z.number().int().min(0).optional() }).strict();
export const categoryUpdateSchema = categorySchema.partial().extend({ isActive: z.boolean().optional() }).strict();
export const vehicleSchema = z.object({
  type: z.enum(['motorcycle', 'scooter', 'car', 'suv', 'commercial', 'other']),
  manufacturer: z.string().trim().min(1).max(60), model: z.string().trim().min(1).max(60),
  registrationNumber: z.string().trim().max(20).optional(),
  fuelType: z.enum(['petrol', 'diesel', 'cng', 'electric', 'hybrid', 'other']).optional(),
  notes: z.string().trim().max(300).optional(),
}).strict();
export const vehicleUpdateSchema = vehicleSchema.partial();
export const customerProfileSchema = z.object({
  name: z.string().trim().min(2).max(80).optional(),
  phone: z.string().trim().regex(/^[+\d][\d\s-]{7,15}$/, 'Invalid phone').optional(),
}).strict();
export const mechanicUpdateSchema = mechanicProfileSchema.partial();
export const verifySchema = z.object({ isVerified: z.boolean() }).strict();
export const userStatusSchema = z.object({ status: z.enum(['active', 'suspended']) }).strict();
export const listQuerySchema = z.object({
  page: z.coerce.number().int().min(1).default(1), limit: z.coerce.number().int().min(1).max(50).default(20),
  q: z.string().trim().max(60).optional(), isVerified: z.enum(['true', 'false']).optional(), role: z.enum(['customer', 'mechanic', 'admin', 'super_admin']).optional(),
});
// Phase 5
const oid = z.string().regex(/^[a-f\d]{24}$/i, 'Invalid id');
export const requestSchema = z.object({ mechanicId: oid, vehicleId: oid.optional(), category: z.string().trim().max(50).optional(),
  issue: z.string().trim().min(5, 'Please describe the problem in a little more detail').max(500), lat, lng, address: z.string().trim().max(200).optional() }).strict();
export const statusSchema = z.object({ status: z.enum(['on_the_way', 'arrived', 'in_progress', 'completed']), amount: z.number().min(0).max(100000).optional() }).strict();
export const bookingListSchema = z.object({ page: z.coerce.number().int().min(1).default(1), limit: z.coerce.number().int().min(1).max(50).default(20),
  status: z.enum(['pending', 'accepted', 'rejected', 'on_the_way', 'arrived', 'in_progress', 'completed', 'cancelled', 'expired', 'disputed']).optional() });
export const reviewSchema = z.object({ rating: z.number().int().min(1).max(5), comment: z.string().trim().max(300).optional() }).strict();
