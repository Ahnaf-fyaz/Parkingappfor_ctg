import { z } from 'zod';

export const CHATTOGRAM_AREAS = [
  'GEC Circle',
  'Agrabad',
  'Khulshi',
  'Nasirabad',
  'Panchlaish',
  'Muradpur',
  'Halishahar',
] as const;

export const registerSchema = z.object({
  fullName: z.string().trim().min(2, 'Full name must be at least 2 characters').max(80),
  email: z.string().trim().email('Valid email address is required').toLowerCase(),
  phone: z.string().trim().min(7, 'Phone number is required').max(20).optional(),
  password: z.string().min(6, 'Password must be at least 6 characters').max(100),
  role: z.enum(['renter', 'owner']).default('renter'),
});

export const loginSchema = z.object({
  email: z.string().trim().email('Valid email address is required').toLowerCase(),
  password: z.string().min(1, 'Password is required'),
});

export const firebaseSyncSchema = z.object({
  role: z.enum(['renter', 'owner']).optional(),
  phone: z.string().trim().max(20).optional(),
  fullName: z.string().trim().min(2).max(80).optional(),
});

export const createSpaceSchema = z.object({
  categoryId: z.coerce.number().int().positive(),
  title: z.string().trim().min(5, 'Title must be at least 5 characters').max(120),
  description: z.string().trim().min(15, 'Description must be at least 15 characters').max(1200),
  address: z.string().trim().min(5, 'Street address is required').max(200),
  area: z.enum(CHATTOGRAM_AREAS),
  city: z.string().trim().default('Chattogram'),
  pricePerHour: z.coerce.number().int().min(20).max(5000),
  pricePerDay: z.coerce.number().int().min(100).max(25000),
  totalSlots: z.coerce.number().int().min(1).max(100),
  parkingType: z.enum(['covered', 'open', 'basement', 'driveway']),
  vehicleSize: z.string().trim().min(2).max(60).default('Sedan / SUV'),
  amenities: z.string().trim().min(2).max(300).default('CCTV, 24/7 Guard'),
  isAvailable: z.boolean().default(true),
  images: z.array(z.string().trim().min(1)).min(1, 'At least one image is required').max(6),
});

export const updateSpaceSchema = createSpaceSchema.partial();

export const createBookingSchema = z.object({
  spaceId: z.coerce.number().int().positive(),
  vehiclePlate: z.string().trim().min(4, 'Vehicle license plate is required').max(40),
  vehicleModel: z.string().trim().min(2, 'Vehicle model is required').max(60),
  startTime: z.string().refine((v) => !Number.isNaN(Date.parse(v)), 'Invalid start time'),
  endTime: z.string().refine((v) => !Number.isNaN(Date.parse(v)), 'Invalid end time'),
  pricingMode: z.enum(['hourly', 'daily']).default('hourly'),
  notes: z.string().trim().max(300).optional(),
});

export const updateBookingStatusSchema = z.object({
  status: z.enum(['confirmed', 'rejected', 'completed']),
});

export const createPaymentSchema = z.object({
  bookingId: z.coerce.number().int().positive(),
  paymentMethod: z.enum(['bKash', 'Nagad', 'Card', 'Rocket']),
  accountReference: z.string().trim().min(4, 'Wallet number or card last 4 digits required').max(40).optional(),
});

export const createReviewSchema = z.object({
  bookingId: z.coerce.number().int().positive(),
  rating: z.coerce.number().int().min(1).max(5),
  comment: z.string().trim().min(5, 'Please share a brief comment (5+ characters)').max(500),
});

export const adminUserUpdateSchema = z.object({
  role: z.enum(['renter', 'owner', 'admin']).optional(),
  isActive: z.boolean().optional(),
});

export const adminSpaceUpdateSchema = z.object({
  isApproved: z.boolean().optional(),
  isAvailable: z.boolean().optional(),
});
