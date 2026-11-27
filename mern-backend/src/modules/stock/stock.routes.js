import { Router } from 'express';
import { requireAuth, requirePermission } from '../../middleware/auth.middleware.js';
import { listStockLogs, logStockMovement } from './stock.controller.js';

const r = Router();

r.use(requireAuth);
r.get('/', requirePermission('stock:view'), listStockLogs);
r.post('/', requirePermission('stock:manage'), logStockMovement);

export default r;
