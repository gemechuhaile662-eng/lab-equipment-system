import { Router } from 'express';
import { requireAuth, requirePermission } from '../../middleware/auth.middleware.js';
import {
  listComponents,
  getComponentById,
  createComponent,
  updateComponent,
  deleteComponent,
} from './components.controller.js';

const r = Router();

r.use(requireAuth);
r.get('/', requirePermission('components:view'), listComponents);
r.get('/:id', requirePermission('components:view'), getComponentById);
r.post('/', requirePermission('components:create'), createComponent);
r.put('/:id', requirePermission('components:update'), updateComponent);
r.delete('/:id', requirePermission('components:delete'), deleteComponent);

export default r;
