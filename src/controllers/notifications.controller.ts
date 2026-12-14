import type { Response, NextFunction } from 'express';
import { pool } from '../db/index.ts';
import type { AuthRequest } from '../middleware/auth.ts';
import { HttpError } from '../middleware/errorHandler.ts';

export async function getMyNotifications(req: AuthRequest, res: Response, next: NextFunction): Promise<void> {
  try {
    const userId = req.authUser!.id;
    const result = await pool.query(
      `
      SELECT id, title, message, type, is_read, related_booking_id, created_at
      FROM notifications
      WHERE user_id = $1
      ORDER BY created_at DESC
      LIMIT 40
      `,
      [userId],
    );

    const unreadCount = result.rows.filter((n) => !n.is_read).length;
    res.json({ notifications: result.rows, unreadCount });
  } catch (err) {
    next(err);
  }
}

export async function markNotificationRead(req: AuthRequest, res: Response, next: NextFunction): Promise<void> {
  try {
    const notificationId = Number(req.params.id);
    if (!notificationId || Number.isNaN(notificationId)) {
      throw new HttpError(400, 'Invalid notification ID.');
    }
    const userId = req.authUser!.id;

    const result = await pool.query(
      `
      UPDATE notifications
      SET is_read = TRUE
      WHERE id = $1 AND user_id = $2
      RETURNING *
      `,
      [notificationId, userId],
    );

    if (!result.rows[0]) {
      throw new HttpError(404, 'Notification not found.');
    }

    res.json({ notification: result.rows[0] });
  } catch (err) {
    next(err);
  }
}

export async function markAllNotificationsRead(req: AuthRequest, res: Response, next: NextFunction): Promise<void> {
  try {
    const userId = req.authUser!.id;
    await pool.query(
      `UPDATE notifications SET is_read = TRUE WHERE user_id = $1 AND is_read = FALSE`,
      [userId],
    );
    res.json({ message: 'All notifications marked as read.' });
  } catch (err) {
    next(err);
  }
}
