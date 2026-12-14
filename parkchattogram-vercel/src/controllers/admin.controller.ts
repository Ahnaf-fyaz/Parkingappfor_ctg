import type { Response, NextFunction } from 'express';
import { pool } from '../db/index.ts';
import type { AuthRequest } from '../middleware/auth.ts';
import { HttpError } from '../middleware/errorHandler.ts';
import { adminSpaceUpdateSchema, adminUserUpdateSchema } from '../validators/schemas.ts';

export async function getAdminDashboard(_req: AuthRequest, res: Response, next: NextFunction): Promise<void> {
  try {
    const [
      kpisRes,
      monthlyBookingsRes,
      monthlyRevenueRes,
      userTrendsRes,
      listingGrowthRes,
      aboveAvgSpacesRes,
      topOwnersRes,
      repeatRentersRes,
      areaStatsRes,
    ] = await Promise.all([
      pool.query(`
        SELECT
          (SELECT COUNT(*)::int FROM users) AS total_users,
          (SELECT COUNT(*)::int FROM users WHERE role = 'owner') AS total_owners,
          (SELECT COUNT(*)::int FROM users WHERE role = 'renter') AS total_renters,
          (SELECT COUNT(*)::int FROM parking_spaces) AS total_spaces,
          (SELECT COUNT(*)::int FROM bookings) AS total_bookings,
          (SELECT COUNT(*)::int FROM payments WHERE payment_status = 'paid') AS completed_payments,
          COALESCE((SELECT SUM(amount)::int FROM payments WHERE payment_status = 'paid'), 0) AS gross_volume,
          COALESCE((SELECT SUM(platform_fee)::int FROM payments WHERE payment_status = 'paid'), 0) AS platform_revenue
      `),
      pool.query(`
        SELECT
          TO_CHAR(DATE_TRUNC('month', start_time), 'YYYY-MM') AS month,
          COUNT(*)::int AS total_bookings,
          COUNT(*) FILTER (WHERE booking_status = 'cancelled')::int AS cancelled_bookings
        FROM bookings
        GROUP BY DATE_TRUNC('month', start_time)
        ORDER BY DATE_TRUNC('month', start_time) ASC
      `),
      pool.query(`
        SELECT
          TO_CHAR(DATE_TRUNC('month', paid_at), 'YYYY-MM') AS month,
          SUM(amount)::int AS gross_revenue,
          SUM(platform_fee)::int AS platform_revenue,
          SUM(owner_payout)::int AS owner_payout
        FROM payments
        WHERE payment_status = 'paid' AND paid_at IS NOT NULL
        GROUP BY DATE_TRUNC('month', paid_at)
        HAVING SUM(amount) > 0
        ORDER BY DATE_TRUNC('month', paid_at) ASC
      `),
      pool.query(`
        SELECT
          TO_CHAR(DATE_TRUNC('month', created_at), 'YYYY-MM') AS month,
          COUNT(*) FILTER (WHERE role = 'renter')::int AS renters,
          COUNT(*) FILTER (WHERE role = 'owner')::int AS owners,
          COUNT(*)::int AS total
        FROM users
        GROUP BY DATE_TRUNC('month', created_at)
        ORDER BY DATE_TRUNC('month', created_at) ASC
      `),
      pool.query(`
        SELECT
          TO_CHAR(DATE_TRUNC('month', created_at), 'YYYY-MM') AS month,
          COUNT(*)::int AS new_listings
        FROM parking_spaces
        GROUP BY DATE_TRUNC('month', created_at)
        ORDER BY DATE_TRUNC('month', created_at) ASC
      `),
      // Subquery: Parking spaces with above-average ratings
      pool.query(`
        SELECT
          ps.id, ps.title, ps.area,
          ROUND(AVG(r.rating)::numeric, 2) AS avg_rating,
          COUNT(r.id)::int AS review_count
        FROM parking_spaces ps
        INNER JOIN bookings b ON b.space_id = ps.id
        INNER JOIN reviews r ON r.booking_id = b.id
        GROUP BY ps.id, ps.title, ps.area
        HAVING AVG(r.rating) >= (SELECT COALESCE(AVG(rating), 0) FROM reviews)
        ORDER BY avg_rating DESC, review_count DESC
        LIMIT 8
      `),
      // View + Subquery: Highest-earning owners
      pool.query(`
        SELECT owner_id, owner_name, owner_email, total_listings::int, total_bookings::int, net_owner_earnings::int
        FROM Owner_Revenue_View
        WHERE net_owner_earnings >= (SELECT COALESCE(AVG(net_owner_earnings), 0) FROM Owner_Revenue_View)
        ORDER BY net_owner_earnings DESC
        LIMIT 8
      `),
      // Subquery: Users with multiple bookings
      pool.query(`
        SELECT u.id, u.full_name, u.email, COUNT(b.id)::int AS booking_count
        FROM users u
        INNER JOIN bookings b ON b.renter_id = u.id
        WHERE u.id IN (
          SELECT renter_id FROM bookings GROUP BY renter_id HAVING COUNT(*) > 1
        )
        GROUP BY u.id, u.full_name, u.email
        ORDER BY booking_count DESC
        LIMIT 8
      `),
      // GROUP BY / HAVING: Area-wise availability
      pool.query(`
        SELECT area, COUNT(*)::int AS listings, SUM(total_slots)::int AS total_slots, ROUND(AVG(price_per_hour)::numeric, 0)::int AS avg_hourly_bdt
        FROM parking_spaces
        WHERE is_available = TRUE AND is_approved = TRUE
        GROUP BY area
        HAVING COUNT(*) >= 1
        ORDER BY listings DESC
      `),
    ]);

    res.json({
      kpis: kpisRes.rows[0],
      charts: {
        monthlyBookings: monthlyBookingsRes.rows,
        monthlyRevenue: monthlyRevenueRes.rows,
        userRegistrationTrends: userTrendsRes.rows,
        parkingListingGrowth: listingGrowthRes.rows,
      },
      dbmsInsights: {
        aboveAverageSpaces: aboveAvgSpacesRes.rows,
        topOwners: topOwnersRes.rows,
        repeatRenters: repeatRentersRes.rows,
        areaAvailability: areaStatsRes.rows,
      },
    });
  } catch (err) {
    next(err);
  }
}

export async function getAdminUsers(req: AuthRequest, res: Response, next: NextFunction): Promise<void> {
  try {
    const q = typeof req.query.q === 'string' ? req.query.q.trim() : '';
    const role = typeof req.query.role === 'string' ? req.query.role.trim() : '';
    const page = Math.max(1, Number(req.query.page) || 1);
    const limit = Math.min(50, Math.max(1, Number(req.query.limit) || 12));
    const offset = (page - 1) * limit;

    const conditions: string[] = [];
    const params: unknown[] = [];

    if (q) {
      params.push(`%${q}%`);
      conditions.push(`(full_name ILIKE $${params.length} OR email ILIKE $${params.length})`);
    }
    if (role) {
      params.push(role);
      conditions.push(`role = $${params.length}`);
    }

    const whereClause = conditions.length ? `WHERE ${conditions.join(' AND ')}` : '';
    const countRes = await pool.query(`SELECT COUNT(*)::int AS total FROM users ${whereClause}`, params);
    const total = countRes.rows[0].total;

    const listRes = await pool.query(
      `
      SELECT id, full_name, email, phone, role, is_active, created_at
      FROM users
      ${whereClause}
      ORDER BY created_at DESC
      LIMIT $${params.length + 1} OFFSET $${params.length + 2}
      `,
      [...params, limit, offset],
    );

    res.json({
      users: listRes.rows,
      pagination: { page, limit, total, totalPages: Math.max(1, Math.ceil(total / limit)) },
    });
  } catch (err) {
    next(err);
  }
}

export async function updateAdminUser(req: AuthRequest, res: Response, next: NextFunction): Promise<void> {
  try {
    const userId = Number(req.params.id);
    if (!userId || Number.isNaN(userId)) throw new HttpError(400, 'Invalid user ID.');
    if (userId === req.authUser!.id) {
      throw new HttpError(400, 'Administrators cannot deactivate or demote themselves.');
    }

    const data = adminUserUpdateSchema.parse(req.body);
    const updates: string[] = [];
    const params: unknown[] = [];

    if (data.role !== undefined) {
      params.push(data.role);
      updates.push(`role = $${params.length}`);
    }
    if (data.isActive !== undefined) {
      params.push(data.isActive);
      updates.push(`is_active = $${params.length}`);
    }
    if (!updates.length) throw new HttpError(400, 'No valid update fields provided.');

    params.push(userId);
    const result = await pool.query(
      `UPDATE users SET ${updates.join(', ')} WHERE id = $${params.length} RETURNING id, full_name, email, phone, role, is_active, created_at`,
      params,
    );
    if (!result.rows[0]) throw new HttpError(404, 'User not found.');
    res.json({ user: result.rows[0] });
  } catch (err) {
    next(err);
  }
}

export async function deleteAdminUser(req: AuthRequest, res: Response, next: NextFunction): Promise<void> {
  try {
    const userId = Number(req.params.id);
    if (!userId || Number.isNaN(userId)) throw new HttpError(400, 'Invalid user ID.');
    if (userId === req.authUser!.id) throw new HttpError(400, 'Cannot delete your own admin account.');

    const bookingCount = await pool.query(`SELECT COUNT(*)::int AS c FROM bookings WHERE renter_id = $1`, [userId]);
    if (bookingCount.rows[0].c > 0) {
      // Preserve referential integrity: deactivate instead of breaking booking history
      const upd = await pool.query(
        `UPDATE users SET is_active = FALSE WHERE id = $1 RETURNING id, full_name, email, role, is_active`,
        [userId],
      );
      if (!upd.rows[0]) throw new HttpError(404, 'User not found.');
      res.json({ message: 'User has booking history and was deactivated to preserve financial records.', user: upd.rows[0] });
      return;
    }

    const del = await pool.query(`DELETE FROM users WHERE id = $1 RETURNING id`, [userId]);
    if (!del.rows[0]) throw new HttpError(404, 'User not found.');
    res.json({ message: 'User deleted successfully.' });
  } catch (err) {
    next(err);
  }
}

export async function getAdminSpaces(req: AuthRequest, res: Response, next: NextFunction): Promise<void> {
  try {
    const q = typeof req.query.q === 'string' ? req.query.q.trim() : '';
    const area = typeof req.query.area === 'string' ? req.query.area.trim() : '';
    const page = Math.max(1, Number(req.query.page) || 1);
    const limit = Math.min(50, Math.max(1, Number(req.query.limit) || 12));
    const offset = (page - 1) * limit;

    const conditions: string[] = [];
    const params: unknown[] = [];

    if (q) {
      params.push(`%${q}%`);
      conditions.push(`(v.title ILIKE $${params.length} OR v.owner_name ILIKE $${params.length} OR v.address ILIKE $${params.length})`);
    }
    if (area) {
      params.push(area);
      conditions.push(`v.area = $${params.length}`);
    }

    const whereClause = conditions.length ? `WHERE ${conditions.join(' AND ')}` : '';
    const countRes = await pool.query(`SELECT COUNT(*)::int AS total FROM Parking_Listing_View v ${whereClause}`, params);
    const total = countRes.rows[0].total;

    const listRes = await pool.query(
      `
      SELECT v.* FROM Parking_Listing_View v
      ${whereClause}
      ORDER BY v.created_at DESC
      LIMIT $${params.length + 1} OFFSET $${params.length + 2}
      `,
      [...params, limit, offset],
    );

    res.json({
      spaces: listRes.rows,
      pagination: { page, limit, total, totalPages: Math.max(1, Math.ceil(total / limit)) },
    });
  } catch (err) {
    next(err);
  }
}

export async function updateAdminSpace(req: AuthRequest, res: Response, next: NextFunction): Promise<void> {
  try {
    const spaceId = Number(req.params.id);
    if (!spaceId || Number.isNaN(spaceId)) throw new HttpError(400, 'Invalid space ID.');
    const data = adminSpaceUpdateSchema.parse(req.body);

    const updates: string[] = [];
    const params: unknown[] = [];
    if (data.isApproved !== undefined) {
      params.push(data.isApproved);
      updates.push(`is_approved = $${params.length}`);
    }
    if (data.isAvailable !== undefined) {
      params.push(data.isAvailable);
      updates.push(`is_available = $${params.length}`);
    }
    if (!updates.length) throw new HttpError(400, 'No valid update fields provided.');

    params.push(spaceId);
    const result = await pool.query(
      `UPDATE parking_spaces SET ${updates.join(', ')}, updated_at = NOW() WHERE id = $${params.length} RETURNING *`,
      params,
    );
    if (!result.rows[0]) throw new HttpError(404, 'Parking space not found.');
    res.json({ space: result.rows[0] });
  } catch (err) {
    next(err);
  }
}

export async function getAdminBookings(req: AuthRequest, res: Response, next: NextFunction): Promise<void> {
  try {
    const q = typeof req.query.q === 'string' ? req.query.q.trim() : '';
    const status = typeof req.query.status === 'string' ? req.query.status.trim() : '';
    const page = Math.max(1, Number(req.query.page) || 1);
    const limit = Math.min(50, Math.max(1, Number(req.query.limit) || 12));
    const offset = (page - 1) * limit;

    const conditions: string[] = [];
    const params: unknown[] = [];
    if (q) {
      params.push(`%${q}%`);
      conditions.push(`(booking_code ILIKE $${params.length} OR renter_name ILIKE $${params.length} OR space_title ILIKE $${params.length})`);
    }
    if (status) {
      params.push(status);
      conditions.push(`booking_status = $${params.length}`);
    }

    const whereClause = conditions.length ? `WHERE ${conditions.join(' AND ')}` : '';
    const countRes = await pool.query(`SELECT COUNT(*)::int AS total FROM Booking_Summary_View ${whereClause}`, params);
    const total = countRes.rows[0].total;

    const listRes = await pool.query(
      `
      SELECT * FROM Booking_Summary_View
      ${whereClause}
      ORDER BY booking_created_at DESC
      LIMIT $${params.length + 1} OFFSET $${params.length + 2}
      `,
      [...params, limit, offset],
    );

    res.json({
      bookings: listRes.rows,
      pagination: { page, limit, total, totalPages: Math.max(1, Math.ceil(total / limit)) },
    });
  } catch (err) {
    next(err);
  }
}

export async function getAdminPayments(req: AuthRequest, res: Response, next: NextFunction): Promise<void> {
  try {
    const status = typeof req.query.status === 'string' ? req.query.status.trim() : '';
    const q = typeof req.query.q === 'string' ? req.query.q.trim() : '';
    const page = Math.max(1, Number(req.query.page) || 1);
    const limit = Math.min(50, Math.max(1, Number(req.query.limit) || 12));
    const offset = (page - 1) * limit;

    const conditions: string[] = [];
    const params: unknown[] = [];
    if (status) {
      params.push(status);
      conditions.push(`payment_status = $${params.length}`);
    }
    if (q) {
      params.push(`%${q}%`);
      conditions.push(`(transaction_ref ILIKE $${params.length} OR booking_code ILIKE $${params.length} OR payer_name ILIKE $${params.length})`);
    }

    const whereClause = conditions.length ? `WHERE ${conditions.join(' AND ')}` : '';
    const countRes = await pool.query(`SELECT COUNT(*)::int AS total FROM Payment_Summary_View ${whereClause}`, params);
    const total = countRes.rows[0].total;

    const listRes = await pool.query(
      `
      SELECT * FROM Payment_Summary_View
      ${whereClause}
      ORDER BY created_at DESC
      LIMIT $${params.length + 1} OFFSET $${params.length + 2}
      `,
      [...params, limit, offset],
    );

    res.json({
      payments: listRes.rows,
      pagination: { page, limit, total, totalPages: Math.max(1, Math.ceil(total / limit)) },
    });
  } catch (err) {
    next(err);
  }
}

export async function getAdminReviews(req: AuthRequest, res: Response, next: NextFunction): Promise<void> {
  try {
    const page = Math.max(1, Number(req.query.page) || 1);
    const limit = Math.min(50, Math.max(1, Number(req.query.limit) || 12));
    const offset = (page - 1) * limit;

    const countRes = await pool.query(`SELECT COUNT(*)::int AS total FROM reviews`);
    const total = countRes.rows[0].total;

    const listRes = await pool.query(
      `
      SELECT
        r.id, r.rating, r.comment, r.created_at,
        ps.title AS space_title, ps.area AS space_area,
        u.full_name AS renter_name, b.booking_code
      FROM reviews r
      INNER JOIN bookings b ON b.id = r.booking_id
      INNER JOIN parking_spaces ps ON ps.id = b.space_id
      INNER JOIN users u ON u.id = b.renter_id
      ORDER BY r.created_at DESC
      LIMIT $1 OFFSET $2
      `,
      [limit, offset],
    );

    res.json({
      reviews: listRes.rows,
      pagination: { page, limit, total, totalPages: Math.max(1, Math.ceil(total / limit)) },
    });
  } catch (err) {
    next(err);
  }
}

export async function deleteAdminReview(req: AuthRequest, res: Response, next: NextFunction): Promise<void> {
  try {
    const reviewId = Number(req.params.id);
    if (!reviewId || Number.isNaN(reviewId)) throw new HttpError(400, 'Invalid review ID.');
    const del = await pool.query(`DELETE FROM reviews WHERE id = $1 RETURNING id`, [reviewId]);
    if (!del.rows[0]) throw new HttpError(404, 'Review not found.');
    res.json({ message: 'Review removed successfully.' });
  } catch (err) {
    next(err);
  }
}
