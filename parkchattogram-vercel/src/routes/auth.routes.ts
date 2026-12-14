import { Router } from 'express';
import { getMe, login, register, syncFirebaseUser } from '../controllers/auth.controller.ts';
import { requireAuth } from '../middleware/auth.ts';

const router = Router();

router.post('/register', register);
router.post('/login', login);
router.post('/firebase-sync', requireAuth, syncFirebaseUser);
router.get('/me', requireAuth, getMe);

export default router;
