import { Router } from 'express';
import { requireAuth, requirePermission } from '../../middleware/auth.middleware.js';
import { listMaintenance, createMaintenance, updateMaintenanceStatus } from './maintenance.controller.js';

const r = Router();

r.use(requireAuth);
r.get('/', requirePermission('maintenance:view'), listMaintenance);
r.post('/', requirePermission('maintenance:manage'), createMaintenance);
r.patch('/:id', requirePermission('maintenance:manage'), updateMaintenanceStatus);

export default r;
