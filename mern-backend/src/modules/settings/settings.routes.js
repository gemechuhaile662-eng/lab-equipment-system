import { Router } from 'express';
import { requireAuth, requirePermission } from '../../middleware/auth.middleware.js';
import { listSettings, updateSettings } from './settings.controller.js';

const r = Router();

r.use(requireAuth);
r.get('/', requirePermission('settings:manage'), listSettings);
r.put('/', requirePermission('settings:manage'), updateSettings);

export default r;
