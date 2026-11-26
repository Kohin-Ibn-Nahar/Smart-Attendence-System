import { Router } from 'express';
import { authenticate, authenticateAllowUnregistered } from '../middleware/auth.js';
import { register, me } from '../controllers/authController.js';

const r = Router();
r.post('/register', authenticateAllowUnregistered, register);
r.get('/me', authenticate, me);
export default r;
