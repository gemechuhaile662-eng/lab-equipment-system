import { Router } from 'express';
import { requireAuth, requirePermission } from '../../middleware/auth.middleware.js';
import { listLabs, createLab } from './labs.controller.js';

const r = Router();

r.use(requireAuth);
r.get('/', requirePermission('labs:view'), listLabs);
r.post('/', requirePermission('labs:manage'), createLab);

export default r;
