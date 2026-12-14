// The API itself. server.ts runs it locally; api/index.js runs it on Vercel.
import express from 'express';
import path from 'path';
import dotenv from 'dotenv';

import authRoutes from './routes/auth.routes.ts';
import spacesRoutes from './routes/spaces.routes.ts';
import bookingsRoutes from './routes/bookings.routes.ts';
import paymentsRoutes from './routes/payments.routes.ts';
import reviewsRoutes from './routes/reviews.routes.ts';
import notificationsRoutes from './routes/notifications.routes.ts';
import adminRoutes from './routes/admin.routes.ts';
import { errorHandler } from './middleware/errorHandler.ts';

dotenv.config();

const app = express();
app.set('trust proxy', true);
app.use(express.json({ limit: '2mb' }));

// Serve uploaded listing images safely
app.use('/uploads', express.static(path.resolve(process.cwd(), 'public', 'uploads')));

// REST API routes
app.use('/api/auth', authRoutes);
app.use('/api/spaces', spacesRoutes);
app.use('/api/bookings', bookingsRoutes);
app.use('/api/payments', paymentsRoutes);
app.use('/api/reviews', reviewsRoutes);
app.use('/api/notifications', notificationsRoutes);
app.use('/api/admin', adminRoutes);

// Unknown /api routes return structured JSON 404
app.use('/api', (_req, res) => {
  res.status(404).json({ error: 'API endpoint not found.' });
});

app.use(errorHandler);

export default app;
