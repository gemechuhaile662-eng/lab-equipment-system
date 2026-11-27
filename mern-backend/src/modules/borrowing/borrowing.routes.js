import { Router } from 'express';
import { requireAuth, requirePermission } from '../../middleware/auth.middleware.js';
import {
  listBorrowings,
  requestBorrow,
  approveBorrow,
  rejectBorrow,
  issueBorrow,
  returnBorrow,
} from './borrowing.controller.js';

const r = Router();

r.use(requireAuth);
r.get('/', requirePermission('borrowing:view'), listBorrowings);
r.post('/request', requirePermission('borrowing:request'), requestBorrow);
r.patch('/:id/approve', requirePermission('borrowing:approve'), approveBorrow);
r.patch('/:id/reject', requirePermission('borrowing:approve'), rejectBorrow);
r.patch('/:id/issue', requirePermission('borrowing:issue'), issueBorrow);
r.patch('/:id/return', requirePermission('borrowing:return'), returnBorrow);

export default r;
