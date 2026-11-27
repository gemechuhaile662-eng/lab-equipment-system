import { Router } from 'express';
import { requireAuth, requireRole } from '../../middleware/auth.middleware.js';
import {
  listUsers,
  listRoles,
  listRolePermissions,
  updateRolePermissions,
  createUser,
  updateUser,
  updateUserRole,
  toggleUserStatus,
} from './users.controller.js';

const r = Router();

r.use(requireAuth, requireRole('Admin'));
r.get('/', listUsers);
r.get('/roles', listRoles);
r.get('/permissions', listRolePermissions);
r.put('/roles/:id/permissions', updateRolePermissions);
r.post('/', createUser);
r.put('/:id', updateUser);
r.patch('/:id/role', updateUserRole);
r.patch('/:id/status', toggleUserStatus);

export default r;
