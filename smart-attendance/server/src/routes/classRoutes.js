import { Router } from 'express';
import { authenticate, requireRole } from '../middleware/auth.js';
import * as c from '../controllers/classController.js';

const r = Router();
r.use(authenticate, requireRole('cr', 'admin'));
r.get('/', c.listClasses);
r.post('/', c.createClass);
r.get('/:id', c.getClass);
r.delete('/:id', c.removeClass);
r.post('/:id/start', c.start);
r.post('/:id/stop', c.stop);
r.delete('/:id/usernames', c.clearUsernames);
r.get('/:id/export.csv', c.exportCsv);
export default r;
