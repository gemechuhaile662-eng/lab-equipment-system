import { Router } from 'express';
import { requireAuth, requirePermission } from '../../middleware/auth.middleware.js';
import {
  listSuppliers,
  createSupplier,
  updateSupplier,
  deleteSupplier,
} from './suppliers.controller.js';

const r = Router();

r.use(requireAuth);
r.get('/', requirePermission('suppliers:view'), listSuppliers);
r.post('/', requirePermission('suppliers:manage'), createSupplier);
r.put('/:id', requirePermission('suppliers:manage'), updateSupplier);
r.delete('/:id', requirePermission('suppliers:manage'), deleteSupplier);

export default r;
