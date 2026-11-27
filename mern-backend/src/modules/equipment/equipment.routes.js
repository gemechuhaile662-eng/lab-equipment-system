import { Router } from 'express';
import { requireAuth, requirePermission } from '../../middleware/auth.middleware.js';
import {
  listEquipment,
  getEquipmentById,
  getEquipmentQr,
  createEquipment,
  updateEquipment,
  deleteEquipment,
} from './equipment.controller.js';

const r = Router();

r.use(requireAuth);
r.get('/', requirePermission('equipment:view'), listEquipment);
r.get('/:id', requirePermission('equipment:view'), getEquipmentById);
r.get('/:id/qr', requirePermission('equipment:view'), getEquipmentQr);
r.post('/', requirePermission('equipment:create'), createEquipment);
r.put('/:id', requirePermission('equipment:update'), updateEquipment);
r.delete('/:id', requirePermission('equipment:delete'), deleteEquipment);

export default r;
