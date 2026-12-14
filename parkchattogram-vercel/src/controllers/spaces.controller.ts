import type { Response, NextFunction } from 'express';
import path from 'path';
import fs from 'fs';
import crypto from 'crypto';
import multer from 'multer';
import { eq, and } from 'drizzle-orm';
import { db, pool } from '../db/index.ts';
import { parkingCategories, parkingSpaces, spaceImages } from '../db/schema.ts';
import type { AuthRequest } from '../middleware/auth.ts';
import { HttpError } from '../middleware/errorHandler.ts';
import { createSpaceSchema, updateSpaceSchema } from '../validators/schemas.ts';

// Vercel's filesystem is read-only except /tmp, and /tmp is not kept
const UPLOAD_DIR = process.env.VERCEL
  ? '/tmp/uploads'
  : path.resolve(process.cwd(), 'public', 'uploads');
fs.mkdirSync(UPLOAD_DIR, { recursive: true });

const ALLOWED_EXTENSIONS = new Set(['.jpg', '.jpeg', '.png', '.webp']);

const storage = multer.diskStorage({
  destination: (_req, _file, cb) => cb(null, UPLOAD_DIR),
  filename: (_req, file, cb) => {
    const ext = path.extname(file.originalname).toLowerCase();
    const safeExt = ALLOWED_EXTENSIONS.has(ext) ? ext : '.jpg';
    cb(null, `space_${crypto.randomUUID()}${safeExt}`);
  },
});

export const spaceImageUpload = multer({
  storage,
  limits: { fileSize: 5 * 1024 * 1024 },
  fileFilter: (_req, file, cb) => {
    const ext = path.extname(file.originalname).toLowerCase();
    if (!ALLOWED_EXTENSIONS.has(ext) || !file.mimetype.startsWith('image/')) {
      cb(new HttpError(400, 'Only JPG, PNG, and WebP images up to 5MB are allowed.'));
      return;
    }
    cb(null, true);
  },
});

export async function uploadSpaceImage(req: AuthRequest, res: Response, next: NextFunction): Promise<void> {
  try {
    if (!req.file) {
      throw new HttpError(400, 'No image file provided.');
    }
    res.status(201).json({ url: `/uploads/${req.file.filename}` });
  } catch (err) {
    next(err);
  }
}

export async function getCategoriesAndAreas(_req: AuthRequest, res: Response, next: NextFunction): Promise<void> {
  try {
    const categories = await db.select().from(parkingCategories).orderBy(parkingCategories.id);
    const areaStatsResult = await pool.query(`
      SELECT
        area,
        COUNT(*)::int AS listing_count,
        COALESCE(SUM(total_slots), 0)::int AS total_slots,
        MIN(price_per_hour)::int AS min_hourly_rate
      FROM parking_spaces
      WHERE is_available = TRUE AND is_approved = TRUE
      GROUP BY area
      HAVING COUNT(*) >= 1
      ORDER BY listing_count DESC, area ASC
    `);
    res.json({
      categories,
      areas: areaStatsResult.rows,
    });
  } catch (err) {
    next(err);
  }
}

export async function listSpaces(req: AuthRequest, res: Response, next: NextFunction): Promise<void> {
  try {
    const q = typeof req.query.q === 'string' ? req.query.q.trim() : '';
    const area = typeof req.query.area === 'string' ? req.query.area.trim() : '';
    const parkingType = typeof req.query.parkingType === 'string' ? req.query.parkingType.trim() : '';
    const categoryId = req.query.categoryId ? Number(req.query.categoryId) : null;
    const minPrice = req.query.minPrice ? Number(req.query.minPrice) : null;
    const maxPrice = req.query.maxPrice ? Number(req.query.maxPrice) : null;
    const startTime = typeof req.query.startTime === 'string' ? req.query.startTime : '';
    const endTime = typeof req.query.endTime === 'string' ? req.query.endTime : '';
    const sortBy = typeof req.query.sortBy === 'string' ? req.query.sortBy : 'rating_desc';
    const page = Math.max(1, Number(req.query.page) || 1);
    const limit = Math.min(48, Math.max(1, Number(req.query.limit) || 12));
    const offset = (page - 1) * limit;

    const conditions: string[] = ['v.is_approved = TRUE', 'v.is_available = TRUE'];
    const params: unknown[] = [];

    if (q) {
      params.push(`%${q}%`);
      const idx = params.length;
      conditions.push(`(v.title ILIKE $${idx} OR v.address ILIKE $${idx} OR v.area ILIKE $${idx} OR v.description ILIKE $${idx})`);
    }
    if (area) {
      params.push(area);
      conditions.push(`v.area = $${params.length}`);
    }
    if (parkingType) {
      params.push(parkingType);
      conditions.push(`v.parking_type = $${params.length}`);
    }
    if (categoryId && !Number.isNaN(categoryId)) {
      params.push(categoryId);
      conditions.push(`v.category_id = $${params.length}`);
    }
    if (minPrice !== null && !Number.isNaN(minPrice)) {
      params.push(minPrice);
      conditions.push(`v.price_per_hour >= $${params.length}`);
    }
    if (maxPrice !== null && !Number.isNaN(maxPrice)) {
      params.push(maxPrice);
      conditions.push(`v.price_per_hour <= $${params.length}`);
    }
    if (startTime && endTime && !Number.isNaN(Date.parse(startTime)) && !Number.isNaN(Date.parse(endTime))) {
      params.push(new Date(startTime).toISOString());
      const startIdx = params.length;
      params.push(new Date(endTime).toISOString());
      const endIdx = params.length;
      conditions.push(`peak_bookings(v.space_id, $${startIdx}::timestamptz, $${endIdx}::timestamptz, ARRAY['pending', 'confirmed']) < v.total_slots`);
    }

    const whereClause = conditions.length ? `WHERE ${conditions.join(' AND ')}` : '';

    let orderClause = 'ORDER BY v.avg_rating DESC, v.confirmed_booking_count DESC, v.space_id ASC';
    if (sortBy === 'price_asc') orderClause = 'ORDER BY v.price_per_hour ASC, v.space_id ASC';
    else if (sortBy === 'price_desc') orderClause = 'ORDER BY v.price_per_hour DESC, v.space_id ASC';
    else if (sortBy === 'popular') orderClause = 'ORDER BY v.confirmed_booking_count DESC, v.avg_rating DESC';
    else if (sortBy === 'newest') orderClause = 'ORDER BY v.created_at DESC';

    const countResult = await pool.query(
      `SELECT COUNT(*)::int AS total FROM Parking_Listing_View v ${whereClause}`,
      params,
    );
    const total = countResult.rows[0]?.total ?? 0;

    const listParams = [...params, limit, offset];
    const dataResult = await pool.query(
      `
      SELECT
        v.*,
        COALESCE(
          (
            SELECT json_agg(json_build_object('id', si.id, 'imageUrl', si.image_url, 'isPrimary', si.is_primary) ORDER BY si.is_primary DESC, si.sort_order ASC)
            FROM space_images si
            WHERE si.space_id = v.space_id
          ),
          '[]'::json
        ) AS images
      FROM Parking_Listing_View v
      ${whereClause}
      ${orderClause}
      LIMIT $${listParams.length - 1} OFFSET $${listParams.length}
      `,
      listParams,
    );

    res.json({
      spaces: dataResult.rows,
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.max(1, Math.ceil(total / limit)),
      },
    });
  } catch (err) {
    next(err);
  }
}

export async function getSpaceById(req: AuthRequest, res: Response, next: NextFunction): Promise<void> {
  try {
    const spaceId = Number(req.params.id);
    if (!spaceId || Number.isNaN(spaceId)) {
      throw new HttpError(400, 'Invalid parking space ID.');
    }

    const spaceResult = await pool.query(
      `
      SELECT
        v.*,
        ps.latitude,
        ps.longitude,
        u.phone AS owner_phone,
        COALESCE(
          (
            SELECT json_agg(json_build_object('id', si.id, 'imageUrl', si.image_url, 'isPrimary', si.is_primary) ORDER BY si.is_primary DESC, si.sort_order ASC)
            FROM space_images si
            WHERE si.space_id = v.space_id
          ),
          '[]'::json
        ) AS images
      FROM Parking_Listing_View v
      INNER JOIN parking_spaces ps ON ps.id = v.space_id
      INNER JOIN users u ON u.id = v.owner_id
      WHERE v.space_id = $1
      LIMIT 1
      `,
      [spaceId],
    );

    const space = spaceResult.rows[0];
    if (!space) {
      throw new HttpError(404, 'Parking space not found.');
    }

    const reviewsResult = await pool.query(
      `
      SELECT r.id, r.rating, r.comment, r.created_at, u.full_name AS renter_name
      FROM reviews r
      INNER JOIN bookings b ON b.id = r.booking_id
      INNER JOIN users u ON u.id = b.renter_id
      WHERE b.space_id = $1
      ORDER BY r.created_at DESC
      `,
      [spaceId],
    );

    const activeWindowsResult = await pool.query(
      `
      SELECT start_time, end_time, booking_status
      FROM bookings
      WHERE space_id = $1
        AND booking_status IN ('pending', 'confirmed')
        AND end_time >= NOW()
      ORDER BY start_time ASC
      LIMIT 20
      `,
      [spaceId],
    );

    res.json({
      space,
      reviews: reviewsResult.rows,
      reservedWindows: activeWindowsResult.rows,
    });
  } catch (err) {
    next(err);
  }
}

export async function getMySpaces(req: AuthRequest, res: Response, next: NextFunction): Promise<void> {
  try {
    const ownerId = req.authUser!.id;
    const result = await pool.query(
      `
      SELECT
        v.*,
        COALESCE(SUM(CASE WHEN p.payment_status = 'paid' THEN p.owner_payout ELSE 0 END), 0)::int AS total_earnings,
        COUNT(DISTINCT CASE WHEN b.booking_status = 'pending' THEN b.id END)::int AS pending_requests,
        COALESCE(
          (
            SELECT json_agg(json_build_object('id', si.id, 'imageUrl', si.image_url, 'isPrimary', si.is_primary) ORDER BY si.is_primary DESC, si.sort_order ASC)
            FROM space_images si
            WHERE si.space_id = v.space_id
          ),
          '[]'::json
        ) AS images
      FROM Parking_Listing_View v
      LEFT JOIN bookings b ON b.space_id = v.space_id
      LEFT JOIN payments p ON p.booking_id = b.id
      WHERE v.owner_id = $1
      GROUP BY v.space_id, v.title, v.description, v.address, v.area, v.city, v.price_per_hour,
               v.price_per_day, v.total_slots, v.parking_type, v.vehicle_size, v.amenities,
               v.is_available, v.is_approved, v.created_at, v.category_id, v.category_name,
               v.owner_id, v.owner_name, v.primary_image, v.avg_rating, v.review_count,
               v.confirmed_booking_count
      ORDER BY v.created_at DESC
      `,
      [ownerId],
    );
    res.json({ spaces: result.rows });
  } catch (err) {
    next(err);
  }
}

export async function createSpace(req: AuthRequest, res: Response, next: NextFunction): Promise<void> {
  const client = await pool.connect();
  try {
    const data = createSpaceSchema.parse(req.body);
    const ownerId = req.authUser!.id;

    await client.query('BEGIN');
    const insertSpace = await client.query(
      `
      INSERT INTO parking_spaces (
        owner_id, category_id, title, description, address, area, city,
        price_per_hour, price_per_day, total_slots, parking_type, vehicle_size,
        amenities, is_available, is_approved
      )
      VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14, TRUE)
      RETURNING *
      `,
      [
        ownerId,
        data.categoryId,
        data.title,
        data.description,
        data.address,
        data.area,
        data.city,
        data.pricePerHour,
        data.pricePerDay,
        data.totalSlots,
        data.parkingType,
        data.vehicleSize,
        data.amenities,
        data.isAvailable,
      ],
    );

    const space = insertSpace.rows[0];
    for (let i = 0; i < data.images.length; i++) {
      await client.query(
        `INSERT INTO space_images (space_id, image_url, is_primary, sort_order) VALUES ($1, $2, $3, $4)`,
        [space.id, data.images[i], i === 0, i],
      );
    }

    await client.query('COMMIT');
    res.status(201).json({ space });
  } catch (err) {
    await client.query('ROLLBACK');
    next(err);
  } finally {
    client.release();
  }
}

export async function updateSpace(req: AuthRequest, res: Response, next: NextFunction): Promise<void> {
  const client = await pool.connect();
  try {
    const spaceId = Number(req.params.id);
    if (!spaceId || Number.isNaN(spaceId)) {
      throw new HttpError(400, 'Invalid parking space ID.');
    }

    const data = updateSpaceSchema.parse(req.body);
    const [existing] = await db
      .select()
      .from(parkingSpaces)
      .where(eq(parkingSpaces.id, spaceId))
      .limit(1);

    if (!existing) {
      throw new HttpError(404, 'Parking space not found.');
    }

    if (existing.ownerId !== req.authUser!.id && req.authUser!.role !== 'admin') {
      throw new HttpError(403, 'You can only modify your own parking listings.');
    }

    await client.query('BEGIN');
    const [updated] = await db
      .update(parkingSpaces)
      .set({
        ...(data.categoryId !== undefined ? { categoryId: data.categoryId } : {}),
        ...(data.title !== undefined ? { title: data.title } : {}),
        ...(data.description !== undefined ? { description: data.description } : {}),
        ...(data.address !== undefined ? { address: data.address } : {}),
        ...(data.area !== undefined ? { area: data.area } : {}),
        ...(data.pricePerHour !== undefined ? { pricePerHour: data.pricePerHour } : {}),
        ...(data.pricePerDay !== undefined ? { pricePerDay: data.pricePerDay } : {}),
        ...(data.totalSlots !== undefined ? { totalSlots: data.totalSlots } : {}),
        ...(data.parkingType !== undefined ? { parkingType: data.parkingType } : {}),
        ...(data.vehicleSize !== undefined ? { vehicleSize: data.vehicleSize } : {}),
        ...(data.amenities !== undefined ? { amenities: data.amenities } : {}),
        ...(data.isAvailable !== undefined ? { isAvailable: data.isAvailable } : {}),
      })
      .where(and(eq(parkingSpaces.id, spaceId)))
      .returning();

    if (data.images && data.images.length > 0) {
      await client.query('DELETE FROM space_images WHERE space_id = $1', [spaceId]);
      for (let i = 0; i < data.images.length; i++) {
        await client.query(
          `INSERT INTO space_images (space_id, image_url, is_primary, sort_order) VALUES ($1, $2, $3, $4)`,
          [spaceId, data.images[i], i === 0, i],
        );
      }
    }

    await client.query('COMMIT');
    res.json({ space: updated });
  } catch (err) {
    await client.query('ROLLBACK');
    next(err);
  } finally {
    client.release();
  }
}

export async function deleteSpace(req: AuthRequest, res: Response, next: NextFunction): Promise<void> {
  try {
    const spaceId = Number(req.params.id);
    if (!spaceId || Number.isNaN(spaceId)) {
      throw new HttpError(400, 'Invalid parking space ID.');
    }

    const [existing] = await db
      .select()
      .from(parkingSpaces)
      .where(eq(parkingSpaces.id, spaceId))
      .limit(1);

    if (!existing) {
      throw new HttpError(404, 'Parking space not found.');
    }
    if (existing.ownerId !== req.authUser!.id && req.authUser!.role !== 'admin') {
      throw new HttpError(403, 'You do not have permission to delete this listing.');
    }

    const activeCheck = await pool.query(
      `SELECT COUNT(*)::int AS active_count FROM bookings WHERE space_id = $1 AND booking_status IN ('pending', 'confirmed')`,
      [spaceId],
    );
    if (activeCheck.rows[0]?.active_count > 0) {
      throw new HttpError(409, 'Cannot delete a space with active or pending bookings.');
    }

    await db.delete(spaceImages).where(eq(spaceImages.spaceId, spaceId));
    await db.delete(parkingSpaces).where(eq(parkingSpaces.id, spaceId));
    res.json({ message: 'Parking space deleted successfully.' });
  } catch (err) {
    next(err);
  }
}
