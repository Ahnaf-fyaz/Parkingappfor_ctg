import { Router } from 'express';
import {
  cancelBooking,
  createBooking,
  getBookingById,
  getMyBookings,
  getOwnerBookings,
  updateBookingStatus,
} from '../controllers/bookings.controller.ts';
import { requireAuth, requireRole } from '../middleware/auth.ts';

const router = Router();

router.post('/', requireAuth, createBooking);
router.get('/my', requireAuth, getMyBookings);
router.get('/owner', requireAuth, requireRole('owner', 'admin'), getOwnerBookings);
router.get('/:id', requireAuth, getBookingById);
router.patch('/:id/status', requireAuth, requireRole('owner', 'admin'), updateBookingStatus);
router.post('/:id/cancel', requireAuth, cancelBooking);

export default router;
