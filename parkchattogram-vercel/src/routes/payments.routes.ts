import { Router } from 'express';
import { createPayment, getMyPayments, getPaymentById } from '../controllers/payments.controller.ts';
import { requireAuth } from '../middleware/auth.ts';

const router = Router();

router.post('/', requireAuth, createPayment);
router.get('/my', requireAuth, getMyPayments);
router.get('/:id', requireAuth, getPaymentById);

export default router;
