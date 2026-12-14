import type { Response, NextFunction } from 'express';
import { pool } from '../db/index.ts';
import type { AuthRequest } from '../middleware/auth.ts';
import { HttpError } from '../middleware/errorHandler.ts';
import { createBookingSchema, updateBookingStatusSchema } from '../validators/schemas.ts';

export async function createBooking(req: AuthRequest, res: Response, next: NextFunction): Promise<void> {
  const client = await pool.connect();
  try {
    const data = createBookingSchema.parse(req.body);
    const renterId = req.authUser!.id;
    const startDate = new Date(data.startTime);
    const endDate = new Date(data.endTime);

    if (endDate <= startDate) {
      throw new HttpError(400, 'End time must be after start time.');
    }

    await client.query('BEGIN');
    const procResult = await client.query(
      `SELECT * FROM create_booking_proc($1, $2, $3, $4, $5::timestamptz, $6::timestamptz, $7, $8)`,
      [
        renterId,
        data.spaceId,
        data.vehiclePlate,
        data.vehicleModel,
        startDate.toISOString(),
        endDate.toISOString(),
        data.pricingMode,
        data.notes ?? null,
      ],
    );
    await client.query('COMMIT');

    const created = procResult.rows[0];
    const summaryResult = await pool.query(
      `SELECT * FROM Booking_Summary_View WHERE booking_id = $1 LIMIT 1`,
      [created.booking_id],
    );

    res.status(201).json({
      booking: summaryResult.rows[0] || created,
    });
  } catch (err) {
    await client.query('ROLLBACK');
    next(err);
  } finally {
    client.release();
  }
}

export async function getMyBookings(req: AuthRequest, res: Response, next: NextFunction): Promise<void> {
  try {
    const renterId = req.authUser!.id;
    const bookingsResult = await pool.query(
      `
      SELECT
        bsv.*,
        r.id AS review_id,
        r.rating AS review_rating,
        r.comment AS review_comment,
        (
          SELECT si.image_url FROM space_images si
          WHERE si.space_id = bsv.space_id
          ORDER BY si.is_primary DESC, si.sort_order ASC LIMIT 1
        ) AS space_image
      FROM Booking_Summary_View bsv
      LEFT JOIN reviews r ON r.booking_id = bsv.booking_id
      WHERE bsv.renter_id = $1
      ORDER BY bsv.booking_created_at DESC
      `,
      [renterId],
    );

    const kpiResult = await pool.query(
      `
      SELECT
        COUNT(*) FILTER (WHERE booking_status = 'confirmed' AND start_time <= NOW() AND end_time >= NOW())::int AS active_bookings,
        COUNT(*) FILTER (WHERE booking_status IN ('pending', 'confirmed') AND start_time > NOW())::int AS upcoming_reservations,
        COUNT(*) FILTER (WHERE booking_status = 'completed')::int AS completed_bookings,
        COALESCE(SUM(CASE WHEN payment_status = 'paid' THEN total_amount ELSE 0 END), 0)::int AS total_spent
      FROM Booking_Summary_View
      WHERE renter_id = $1
      `,
      [renterId],
    );

    res.json({
      bookings: bookingsResult.rows,
      summary: kpiResult.rows[0],
    });
  } catch (err) {
    next(err);
  }
}

export async function getOwnerBookings(req: AuthRequest, res: Response, next: NextFunction): Promise<void> {
  try {
    const ownerId = req.authUser!.id;
    const bookingsResult = await pool.query(
      `
      SELECT bsv.*
      FROM Booking_Summary_View bsv
      WHERE bsv.owner_id = $1
      ORDER BY bsv.booking_created_at DESC
      `,
      [ownerId],
    );

    const summaryResult = await pool.query(
      `
      SELECT
        (SELECT COUNT(*)::int FROM parking_spaces WHERE owner_id = $1) AS total_listings,
        (SELECT COUNT(*)::int FROM parking_spaces WHERE owner_id = $1 AND is_available = TRUE AND is_approved = TRUE) AS active_listings,
        COUNT(*) FILTER (WHERE bsv.booking_status = 'pending')::int AS pending_requests,
        COUNT(*) FILTER (WHERE bsv.booking_status = 'confirmed')::int AS confirmed_reservations,
        COALESCE((SELECT net_owner_earnings::int FROM Owner_Revenue_View WHERE owner_id = $1), 0) AS total_earnings
      FROM Booking_Summary_View bsv
      WHERE bsv.owner_id = $1
      `,
      [ownerId],
    );

    const monthlyReport = await pool.query(
      `SELECT * FROM generate_owner_revenue_report($1) ORDER BY month_label ASC`,
      [ownerId],
    );

    const reviewsResult = await pool.query(
      `
      SELECT r.id, r.rating, r.comment, r.created_at, ps.title AS space_title, u.full_name AS renter_name
      FROM reviews r
      INNER JOIN bookings b ON b.id = r.booking_id
      INNER JOIN parking_spaces ps ON ps.id = b.space_id
      INNER JOIN users u ON u.id = b.renter_id
      WHERE ps.owner_id = $1
      ORDER BY r.created_at DESC
      LIMIT 12
      `,
      [ownerId],
    );

    res.json({
      bookings: bookingsResult.rows,
      summary: summaryResult.rows[0],
      monthlyRevenue: monthlyReport.rows,
      reviews: reviewsResult.rows,
    });
  } catch (err) {
    next(err);
  }
}

export async function getBookingById(req: AuthRequest, res: Response, next: NextFunction): Promise<void> {
  try {
    const bookingId = Number(req.params.id);
    if (!bookingId || Number.isNaN(bookingId)) {
      throw new HttpError(400, 'Invalid booking ID.');
    }

    const result = await pool.query(
      `
      SELECT
        bsv.*,
        p.id AS payment_id,
        p.platform_fee,
        p.owner_payout,
        r.id AS review_id,
        r.rating AS review_rating,
        r.comment AS review_comment
      FROM Booking_Summary_View bsv
      LEFT JOIN payments p ON p.booking_id = bsv.booking_id
      LEFT JOIN reviews r ON r.booking_id = bsv.booking_id
      WHERE bsv.booking_id = $1
      LIMIT 1
      `,
      [bookingId],
    );

    const booking = result.rows[0];
    if (!booking) {
      throw new HttpError(404, 'Booking not found.');
    }

    const user = req.authUser!;
    if (booking.renter_id !== user.id && booking.owner_id !== user.id && user.role !== 'admin') {
      throw new HttpError(403, 'You do not have permission to view this booking.');
    }

    res.json({ booking });
  } catch (err) {
    next(err);
  }
}

export async function updateBookingStatus(req: AuthRequest, res: Response, next: NextFunction): Promise<void> {
  const client = await pool.connect();
  try {
    const bookingId = Number(req.params.id);
    if (!bookingId || Number.isNaN(bookingId)) {
      throw new HttpError(400, 'Invalid booking ID.');
    }
    const { status } = updateBookingStatusSchema.parse(req.body);
    const user = req.authUser!;

    await client.query('BEGIN');
    const bookingRes = await client.query(
      `
      SELECT b.*, ps.owner_id, ps.total_slots
      FROM bookings b
      INNER JOIN parking_spaces ps ON ps.id = b.space_id
      WHERE b.id = $1
      FOR UPDATE
      `,
      [bookingId],
    );

    const booking = bookingRes.rows[0];
    if (!booking) {
      throw new HttpError(404, 'Booking not found.');
    }
    if (booking.owner_id !== user.id && user.role !== 'admin') {
      throw new HttpError(403, 'Only the parking space owner can approve or update this booking.');
    }

    const current = booking.booking_status;
    const allowed =
      (current === 'pending' && (status === 'confirmed' || status === 'rejected')) ||
      (current === 'confirmed' && status === 'completed');

    if (!allowed) {
      throw new HttpError(400, `Cannot change booking status from ${current} to ${status}.`);
    }

    if (status === 'confirmed') {
      const overlapRes = await client.query(
        `
        SELECT peak_bookings($1, $3, $4, ARRAY['confirmed'], $2) AS overlap_count
        `,
        [booking.space_id, bookingId, booking.start_time, booking.end_time],
      );
      if (overlapRes.rows[0].overlap_count >= booking.total_slots) {
        throw new HttpError(409, 'All slots for this time window are already confirmed.');
      }
    }

    await client.query(
      `UPDATE bookings SET booking_status = $1, updated_at = NOW() WHERE id = $2`,
      [status, bookingId],
    );

    // If rejected and a paid payment existed, refund it
    if (status === 'rejected') {
      await client.query(
        `UPDATE payments SET payment_status = 'refunded' WHERE booking_id = $1 AND payment_status = 'paid'`,
        [bookingId],
      );
    }

    await client.query('COMMIT');

    const updatedSummary = await pool.query(
      `SELECT * FROM Booking_Summary_View WHERE booking_id = $1 LIMIT 1`,
      [bookingId],
    );
    res.json({ booking: updatedSummary.rows[0] });
  } catch (err) {
    await client.query('ROLLBACK');
    next(err);
  } finally {
    client.release();
  }
}

export async function cancelBooking(req: AuthRequest, res: Response, next: NextFunction): Promise<void> {
  const client = await pool.connect();
  try {
    const bookingId = Number(req.params.id);
    if (!bookingId || Number.isNaN(bookingId)) {
      throw new HttpError(400, 'Invalid booking ID.');
    }

    const user = req.authUser!;
    if (user.role === 'admin') {
      // Admin override inside transaction
      await client.query('BEGIN');
      await client.query(
        `UPDATE bookings SET booking_status = 'cancelled', updated_at = NOW() WHERE id = $1`,
        [bookingId],
      );
      await client.query(
        `UPDATE payments SET payment_status = 'refunded' WHERE booking_id = $1 AND payment_status = 'paid'`,
        [bookingId],
      );
      await client.query('COMMIT');
    } else {
      await client.query('BEGIN');
      await client.query('CALL cancel_booking_proc($1, $2)', [bookingId, user.id]);
      await client.query('COMMIT');
    }

    const summary = await pool.query(
      `SELECT * FROM Booking_Summary_View WHERE booking_id = $1 LIMIT 1`,
      [bookingId],
    );
    res.json({ booking: summary.rows[0] });
  } catch (err) {
    await client.query('ROLLBACK');
    next(err);
  } finally {
    client.release();
  }
}
