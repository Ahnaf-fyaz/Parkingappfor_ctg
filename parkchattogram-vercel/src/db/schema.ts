import { relations, sql } from 'drizzle-orm';
import {
  boolean,
  check,
  doublePrecision,
  index,
  integer,
  pgTable,
  serial,
  text,
  timestamp,
} from 'drizzle-orm/pg-core';

export const users = pgTable(
  'users',
  {
    id: serial('id').primaryKey(),
    uid: text('uid').unique(),
    fullName: text('full_name').notNull(),
    email: text('email').notNull().unique(),
    phone: text('phone'),
    passwordHash: text('password_hash'),
    role: text('role').notNull().default('renter'), // 'renter' | 'owner' | 'admin'
    isActive: boolean('is_active').notNull().default(true),
    avatarUrl: text('avatar_url'),
    createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => [
    index('idx_users_role').on(table.role),
    check("users_role_check", sql`role IN ('renter', 'owner', 'admin')`),
  ],
);

export const parkingCategories = pgTable('parking_categories', {
  id: serial('id').primaryKey(),
  name: text('name').notNull().unique(),
  description: text('description').notNull(),
  vehicleType: text('vehicle_type').notNull().default('Car & SUV'),
  createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
});

export const parkingSpaces = pgTable(
  'parking_spaces',
  {
    id: serial('id').primaryKey(),
    ownerId: integer('owner_id')
      .references(() => users.id, { onDelete: 'cascade' })
      .notNull(),
    categoryId: integer('category_id')
      .references(() => parkingCategories.id)
      .notNull(),
    title: text('title').notNull(),
    description: text('description').notNull(),
    address: text('address').notNull(),
    area: text('area').notNull(), // GEC Circle, Agrabad, Khulshi, Nasirabad, Panchlaish, Muradpur, Halishahar
    city: text('city').notNull().default('Chattogram'),
    latitude: doublePrecision('latitude'),
    longitude: doublePrecision('longitude'),
    pricePerHour: integer('price_per_hour').notNull(), // BDT
    pricePerDay: integer('price_per_day').notNull(), // BDT
    totalSlots: integer('total_slots').notNull().default(1),
    parkingType: text('parking_type').notNull(), // 'covered' | 'open' | 'basement' | 'driveway'
    vehicleSize: text('vehicle_size').notNull().default('Sedan / SUV'),
    amenities: text('amenities').notNull().default('CCTV, 24/7 Guard'),
    isAvailable: boolean('is_available').notNull().default(true),
    isApproved: boolean('is_approved').notNull().default(true),
    createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
    updatedAt: timestamp('updated_at', { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => [
    index('idx_spaces_location').on(table.area, table.city),
    index('idx_spaces_owner').on(table.ownerId),
    index('idx_spaces_category').on(table.categoryId),
    index('idx_spaces_available').on(table.isAvailable, table.isApproved),
    check("parking_spaces_price_per_hour_check", sql`price_per_hour > 0`),
    check("parking_spaces_price_per_day_check", sql`price_per_day > 0`),
    check("parking_spaces_total_slots_check", sql`total_slots >= 1`),
    check("parking_spaces_parking_type_check", sql`parking_type IN ('covered', 'open', 'basement', 'driveway')`),
  ],
);

export const spaceImages = pgTable(
  'space_images',
  {
    id: serial('id').primaryKey(),
    spaceId: integer('space_id')
      .references(() => parkingSpaces.id, { onDelete: 'cascade' })
      .notNull(),
    imageUrl: text('image_url').notNull(),
    isPrimary: boolean('is_primary').notNull().default(false),
    sortOrder: integer('sort_order').notNull().default(0),
  },
  (table) => [index('idx_space_images_space').on(table.spaceId)],
);

export const bookings = pgTable(
  'bookings',
  {
    id: serial('id').primaryKey(),
    bookingCode: text('booking_code').notNull().unique(),
    renterId: integer('renter_id')
      .references(() => users.id, { onDelete: 'restrict' })
      .notNull(),
    spaceId: integer('space_id')
      .references(() => parkingSpaces.id, { onDelete: 'restrict' })
      .notNull(),
    vehiclePlate: text('vehicle_plate').notNull(),
    vehicleModel: text('vehicle_model').notNull(),
    startTime: timestamp('start_time', { withTimezone: true }).notNull(),
    endTime: timestamp('end_time', { withTimezone: true }).notNull(),
    pricingMode: text('pricing_mode').notNull().default('hourly'), // 'hourly' | 'daily'
    totalAmount: integer('total_amount').notNull(), // BDT
    bookingStatus: text('booking_status').notNull().default('pending'), // 'pending' | 'confirmed' | 'rejected' | 'completed' | 'cancelled'
    notes: text('notes'),
    createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
    updatedAt: timestamp('updated_at', { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => [
    index('idx_bookings_renter').on(table.renterId),
    index('idx_bookings_space').on(table.spaceId),
    index('idx_bookings_status').on(table.bookingStatus),
    index('idx_bookings_dates').on(table.spaceId, table.startTime, table.endTime),
    check("bookings_pricing_mode_check", sql`pricing_mode IN ('hourly', 'daily')`),
    check("bookings_total_amount_check", sql`total_amount > 0`),
    check("bookings_booking_status_check", sql`booking_status IN ('pending', 'confirmed', 'rejected', 'completed', 'cancelled')`),
    check("chk_booking_time_range", sql`end_time > start_time`),
  ],
);

export const payments = pgTable(
  'payments',
  {
    id: serial('id').primaryKey(),
    bookingId: integer('booking_id')
      .references(() => bookings.id, { onDelete: 'cascade' })
      .notNull()
      .unique(),
    payerId: integer('payer_id')
      .references(() => users.id, { onDelete: 'restrict' })
      .notNull(),
    amount: integer('amount').notNull(),
    platformFee: integer('platform_fee').notNull().default(0),
    ownerPayout: integer('owner_payout').notNull().default(0),
    paymentMethod: text('payment_method').notNull(), // 'bKash' | 'Nagad' | 'Card' | 'Rocket'
    transactionRef: text('transaction_ref').notNull().unique(),
    paymentStatus: text('payment_status').notNull().default('pending'), // 'pending' | 'paid' | 'refunded' | 'failed'
    paidAt: timestamp('paid_at', { withTimezone: true }),
    createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => [
    index('idx_payments_status').on(table.paymentStatus),
    index('idx_payments_payer').on(table.payerId),
    check("payments_amount_check", sql`amount > 0`),
    check("payments_payment_method_check", sql`payment_method IN ('bKash', 'Nagad', 'Card', 'Rocket')`),
    check("payments_payment_status_check", sql`payment_status IN ('pending', 'paid', 'refunded', 'failed')`),
  ],
);

export const reviews = pgTable(
  'reviews',
  {
    id: serial('id').primaryKey(),
    bookingId: integer('booking_id')
      .references(() => bookings.id, { onDelete: 'cascade' })
      .notNull()
      .unique(),
    rating: integer('rating').notNull(), // 1-5
    comment: text('comment').notNull(),
    createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => [
    check("reviews_rating_check", sql`rating BETWEEN 1 AND 5`),
  ],
);

export const notifications = pgTable(
  'notifications',
  {
    id: serial('id').primaryKey(),
    userId: integer('user_id')
      .references(() => users.id, { onDelete: 'cascade' })
      .notNull(),
    title: text('title').notNull(),
    message: text('message').notNull(),
    type: text('type').notNull().default('booking'), // 'booking' | 'payment' | 'review' | 'system'
    isRead: boolean('is_read').notNull().default(false),
    relatedBookingId: integer('related_booking_id'),
    createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => [index('idx_notifications_user').on(table.userId, table.isRead)],
);

export const auditLogs = pgTable(
  'audit_logs',
  {
    id: serial('id').primaryKey(),
    tableName: text('table_name').notNull(),
    recordId: integer('record_id').notNull(),
    action: text('action').notNull(),
    actorId: integer('actor_id'),
    details: text('details').notNull(),
    createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => [index('idx_audit_table').on(table.tableName, table.createdAt)],
);

// Relations
export const usersRelations = relations(users, ({ many }) => ({
  ownedSpaces: many(parkingSpaces),
  bookings: many(bookings),
  payments: many(payments),
  notifications: many(notifications),
}));

export const parkingCategoriesRelations = relations(parkingCategories, ({ many }) => ({
  spaces: many(parkingSpaces),
}));

export const parkingSpacesRelations = relations(parkingSpaces, ({ one, many }) => ({
  owner: one(users, {
    fields: [parkingSpaces.ownerId],
    references: [users.id],
  }),
  category: one(parkingCategories, {
    fields: [parkingSpaces.categoryId],
    references: [parkingCategories.id],
  }),
  images: many(spaceImages),
  bookings: many(bookings),
}));

export const spaceImagesRelations = relations(spaceImages, ({ one }) => ({
  space: one(parkingSpaces, {
    fields: [spaceImages.spaceId],
    references: [parkingSpaces.id],
  }),
}));

export const bookingsRelations = relations(bookings, ({ one }) => ({
  renter: one(users, {
    fields: [bookings.renterId],
    references: [users.id],
  }),
  space: one(parkingSpaces, {
    fields: [bookings.spaceId],
    references: [parkingSpaces.id],
  }),
  payment: one(payments, {
    fields: [bookings.id],
    references: [payments.bookingId],
  }),
  review: one(reviews, {
    fields: [bookings.id],
    references: [reviews.bookingId],
  }),
}));

export const paymentsRelations = relations(payments, ({ one }) => ({
  booking: one(bookings, {
    fields: [payments.bookingId],
    references: [bookings.id],
  }),
  payer: one(users, {
    fields: [payments.payerId],
    references: [users.id],
  }),
}));

export const reviewsRelations = relations(reviews, ({ one }) => ({
  booking: one(bookings, {
    fields: [reviews.bookingId],
    references: [bookings.id],
  }),
}));

export const notificationsRelations = relations(notifications, ({ one }) => ({
  user: one(users, {
    fields: [notifications.userId],
    references: [users.id],
  }),
}));
