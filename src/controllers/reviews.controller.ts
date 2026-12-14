import type { Response, NextFunction } from 'express';
import { pool } from '../db/index.ts';
import type { AuthRequest } from '../middleware/auth.ts';
import { HttpError } from '../middleware/errorHandler.ts';
import { createReviewSchema } from '../validators/schemas.ts';

export async function createReview(req: AuthRequest, res: Response, next: NextFunction): Promise<void> {
  try {
    const data = createReviewSchema.parse(req.body);
    const renterId = req.authUser!.id;

    const bookingRes = await pool.query(
      `SELECT id, renter_id, space_id, booking_status FROM bookings WHERE id = $1 LIMIT 1`,
      [data.bookingId],
    );
    const booking = bookingRes.rows[0];
    if (!booking) {
      throw new HttpError(404, 'Booking not found.');
    }
    if (booking.renter_id !== renterId) {
      throw new HttpError(403, 'You can only review bookings you made.');
    }
    if (booking.booking_status !== 'completed') {
      throw new HttpError(400, 'Reviews can only be submitted after a booking is completed.');
    }

    const existing = await pool.query(
      `SELECT id FROM reviews WHERE booking_id = $1 LIMIT 1`,
      [data.bookingId],
    );
    if (existing.rows[0]) {
      throw new HttpError(409, 'You have already reviewed this booking.');
    }

    const inserted = await pool.query(
      `
      INSERT INTO reviews (booking_id, rating, comment)
      VALUES ($1, $2, $3)
      RETURNING *
      `,
      [data.bookingId, data.rating, data.comment],
    );

    res.status(201).json({ review: inserted.rows[0] });
  } catch (err) {
    next(err);
  }
}

export async function getSpaceReviews(req: AuthRequest, res: Response, next: NextFunction): Promise<void> {
  try {
    const spaceId = Number(req.params.spaceId);
    if (!spaceId || Number.isNaN(spaceId)) {
      throw new HttpError(400, 'Invalid parking space ID.');
    }

    const reviewsRes = await pool.query(
      `
      SELECT r.id, r.booking_id, b.space_id, r.rating, r.comment, r.created_at, u.full_name AS renter_name
      FROM reviews r
      INNER JOIN bookings b ON b.id = r.booking_id
      INNER JOIN users u ON u.id = b.renter_id
      WHERE b.space_id = $1
      ORDER BY r.created_at DESC
      `,
      [spaceId],
    );

    const statsRes = await pool.query(
      `
      SELECT
        ROUND(COALESCE(AVG(rating), 0)::numeric, 2) AS avg_rating,
        COUNT(*)::int AS review_count
      FROM reviews r
      INNER JOIN bookings b ON b.id = r.booking_id
      WHERE b.space_id = $1
      `,
      [spaceId],
    );

    res.json({
      reviews: reviewsRes.rows,
      stats: statsRes.rows[0],
    });
  } catch (err) {
    next(err);
  }
}
