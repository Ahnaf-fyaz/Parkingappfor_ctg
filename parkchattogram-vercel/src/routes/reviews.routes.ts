import { Router } from 'express';
import { createReview, getSpaceReviews } from '../controllers/reviews.controller.ts';
import { requireAuth } from '../middleware/auth.ts';

const router = Router();

router.post('/', requireAuth, createReview);
router.get('/space/:spaceId', getSpaceReviews);

export default router;
