import { Router } from 'express';
import { authenticate, requireRole } from '../middleware/auth.js';
import * as a from '../controllers/adminController.js';

const r = Router();
// Every admin endpoint is gated server-side, regardless of what the frontend shows.
r.use(authenticate, requireRole('admin'));
r.get('/stats', a.stats);
r.get('/users', a.listUsers);
r.get('/users/:id', a.getUser);
r.patch('/users/:id/status', a.setStatus);
r.patch('/users/:id/role', a.setRole);
r.delete('/users/:id', a.deleteUser);
r.get('/classes', a.listClasses);
r.get('/classes/:id', a.getClass);
r.delete('/classes/:id', a.deleteClass);
r.get('/audit-logs', a.auditLogs);
export default r;
