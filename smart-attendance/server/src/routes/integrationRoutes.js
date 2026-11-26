import { Router } from 'express';
import { authenticate, requireRole } from '../middleware/auth.js';
import * as i from '../controllers/integrationController.js';

const r = Router();
r.get('/google/callback', i.googleCallback); // browser redirect from Google; identity comes from encrypted state
r.use(authenticate, requireRole('cr', 'admin'));
r.get('/google/auth-url', i.googleAuthUrl);
r.get('/google/status', i.googleStatus);
r.delete('/google', i.googleDisconnect);
export default r;
