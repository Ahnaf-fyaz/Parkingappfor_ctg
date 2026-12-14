import type { Response, NextFunction } from 'express';
import crypto from 'crypto';
import { pool } from '../db/index.ts';
import { ENV } from '../config/env.ts';
import type { AuthRequest } from '../middleware/auth.ts';
import { HttpError } from '../middleware/errorHandler.ts';
import { createPaymentSchema } from '../validators/schemas.ts';

export async function createPayment(req: AuthRequest, res: Response, next: NextFunction): Promise<void> {
  const client = await pool.connect();
  try {
    const data = createPaymentSchema.parse(req.body);
    const payerId = req.authUser!.id;

    await client.query('BEGIN');
    const bookingRes = await client.query(
      `SELECT id, renter_id, total_amount, booking_status FROM bookings WHERE id = $1 FOR UPDATE`,
      [data.bookingId],
    );

    const booking = bookingRes.rows[0];
    if (!booking) {
      throw new HttpError(404, 'Booking not found.');
    }
    if (booking.renter_id !== payerId && req.authUser!.role !== 'admin') {
      throw new HttpError(403, 'You can only pay for your own bookings.');
    }
    if (booking.booking_status === 'cancelled' || booking.booking_status === 'rejected') {
      throw new HttpError(400, `Cannot pay for a ${booking.booking_status} booking.`);
    }

    const existingPay = await client.query(
      `SELECT id, payment_status FROM payments WHERE booking_id = $1 FOR UPDATE`,
      [data.bookingId],
    );
    if (existingPay.rows[0]?.payment_status === 'paid') {
      throw new HttpError(409, 'Payment has already been completed for this booking.');
    }

    const amount = Number(booking.total_amount);
    const platformFee = Math.round(amount * ENV.PLATFORM_FEE_RATE);
    const ownerPayout = amount - platformFee;
    const prefix = data.paymentMethod.slice(0, 2).toUpperCase();
    const transactionRef = `${prefix}-CTG-${crypto.randomBytes(3).toString('hex').toUpperCase()}`;

    let paymentId: number;
    if (existingPay.rows[0]) {
      const upd = await client.query(
        `
        UPDATE payments
        SET payment_method = $1, transaction_ref = $2, payment_status = 'paid', paid_at = NOW()
        WHERE id = $3
        RETURNING id
        `,
        [data.paymentMethod, transactionRef, existingPay.rows[0].id],
      );
      paymentId = upd.rows[0].id;
    } else {
      const ins = await client.query(
        `
        INSERT INTO payments (
          booking_id, payer_id, amount, platform_fee, owner_payout,
          payment_method, transaction_ref, payment_status, paid_at
        )
        VALUES ($1, $2, $3, $4, $5, $6, $7, 'paid', NOW())
        RETURNING id
        `,
        [data.bookingId, payerId, amount, platformFee, ownerPayout, data.paymentMethod, transactionRef],
      );
      paymentId = ins.rows[0].id;
    }

    await client.query('COMMIT');

    const summaryRes = await pool.query(
      `SELECT * FROM Payment_Summary_View WHERE payment_id = $1 LIMIT 1`,
      [paymentId],
    );
    res.status(201).json({ payment: summaryRes.rows[0] });
  } catch (err) {
    await client.query('ROLLBACK');
    next(err);
  } finally {
    client.release();
  }
}

export async function getMyPayments(req: AuthRequest, res: Response, next: NextFunction): Promise<void> {
  try {
    const payerId = req.authUser!.id;
    const result = await pool.query(
      `
      SELECT *
      FROM Payment_Summary_View
      WHERE payer_id = $1
      ORDER BY created_at DESC
      `,
      [payerId],
    );
    res.json({ payments: result.rows });
  } catch (err) {
    next(err);
  }
}

export async function getPaymentById(req: AuthRequest, res: Response, next: NextFunction): Promise<void> {
  try {
    const paymentId = Number(req.params.id);
    if (!paymentId || Number.isNaN(paymentId)) {
      throw new HttpError(400, 'Invalid payment ID.');
    }

    const result = await pool.query(
      `SELECT * FROM Payment_Summary_View WHERE payment_id = $1 LIMIT 1`,
      [paymentId],
    );
    const payment = result.rows[0];
    if (!payment) {
      throw new HttpError(404, 'Payment record not found.');
    }

    const user = req.authUser!;
    if (payment.payer_id !== user.id && payment.owner_id !== user.id && user.role !== 'admin') {
      throw new HttpError(403, 'You do not have permission to view this payment receipt.');
    }

    res.json({ payment });
  } catch (err) {
    next(err);
  }
}
