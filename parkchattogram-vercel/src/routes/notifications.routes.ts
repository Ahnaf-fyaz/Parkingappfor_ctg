import { Router } from 'express';
import {
  getMyNotifications,
  markAllNotificationsRead,
  markNotificationRead,
} from '../controllers/notifications.controller.ts';
import { requireAuth } from '../middleware/auth.ts';

const router = Router();

router.get('/', requireAuth, getMyNotifications);
router.patch('/read-all', requireAuth, markAllNotificationsRead);
router.patch('/:id/read', requireAuth, markNotificationRead);

export default router;
