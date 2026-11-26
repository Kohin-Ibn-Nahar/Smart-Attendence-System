import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import morgan from 'morgan';
import rateLimit from 'express-rate-limit';
import crypto from 'crypto';
import { env } from './config/env.js';
import { notFound, errorHandler } from './middleware/error.js';
import authRoutes from './routes/authRoutes.js';
import classRoutes from './routes/classRoutes.js';
import adminRoutes from './routes/adminRoutes.js';
import integrationRoutes from './routes/integrationRoutes.js';
import { zoomWebhook } from './controllers/zoomWebhook.js';
import { emitToClass } from './services/events.js';

export function createApp() {
  const app = express();
  app.set('trust proxy', 1);
  app.use(helmet());
  app.use(cors({ origin: env.clientOrigin, credentials: true }));
  if (env.nodeEnv !== 'test') app.use(morgan('dev'));

  // Raw body required for Zoom signature verification — must come BEFORE express.json()
  app.post('/webhooks/zoom', express.raw({ type: '*/*', limit: '256kb' }), zoomWebhook);

  app.use(express.json({ limit: '50kb' }));

  // Worker → API event relay (shared-secret protected, not exposed to browsers)
  app.post('/internal/events', (req, res) => {
    const a = Buffer.from(String(req.headers['x-internal-secret'] || ''));
    const b = Buffer.from(env.internalSecret);
    if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) return res.sendStatus(401);
    const { type, classId, payload } = req.body || {};
    if (['bot:status', 'username:new'].includes(type) && classId) emitToClass(classId, type, payload);
    res.sendStatus(204);
  });

  app.get('/api/health', (_req, res) => res.json({ ok: true, app: env.appName }));
  app.get('/api/config', (_req, res) => res.json({ appName: env.appName }));

  app.use('/api', rateLimit({ windowMs: 60_000, limit: 300, standardHeaders: true, legacyHeaders: false }));
  app.use('/api/auth', authRoutes);
  app.use('/api/classes', classRoutes);
  app.use('/api/integrations', integrationRoutes);
  app.use('/api/admin', adminRoutes);

  app.use(notFound);
  app.use(errorHandler);
  return app;
}
