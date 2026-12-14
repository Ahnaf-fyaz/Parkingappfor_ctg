import { Router } from 'express';
import {
  deleteAdminReview,
  deleteAdminUser,
  getAdminBookings,
  getAdminDashboard,
  getAdminPayments,
  getAdminReviews,
  getAdminSpaces,
  getAdminUsers,
  updateAdminSpace,
  updateAdminUser,
} from '../controllers/admin.controller.ts';
import { requireAuth, requireRole } from '../middleware/auth.ts';

const router = Router();

router.use(requireAuth, requireRole('admin'));

router.get('/dashboard', getAdminDashboard);
router.get('/users', getAdminUsers);
router.patch('/users/:id', updateAdminUser);
router.delete('/users/:id', deleteAdminUser);
router.get('/spaces', getAdminSpaces);
router.patch('/spaces/:id', updateAdminSpace);
router.get('/bookings', getAdminBookings);
router.get('/payments', getAdminPayments);
router.get('/reviews', getAdminReviews);
router.delete('/reviews/:id', deleteAdminReview);

export default router;
