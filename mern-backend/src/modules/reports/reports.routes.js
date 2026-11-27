import { Router } from 'express';
import { requireAuth, requirePermission } from '../../middleware/auth.middleware.js';
import {
  getDashboardStats,
  getLowStockAlerts,
  getDamagedEquipment,
  getReportsSummary,
  downloadEquipmentCsv,
  downloadComponentsCsv,
  downloadBorrowingsCsv,
  downloadEquipmentPdf,
  globalSearch,
  listActivityLogs,
} from './reports.controller.js';

const r = Router();

r.use(requireAuth);
r.get('/search', globalSearch);
r.get('/dashboard', requirePermission('dashboard:view'), getDashboardStats);
r.get('/low-stock', requirePermission('dashboard:view'), getLowStockAlerts);
r.get('/damaged', requirePermission('reports:view'), getDamagedEquipment);
r.get('/summary', requirePermission('reports:view'), getReportsSummary);
r.get('/equipment/csv', requirePermission('reports:view'), downloadEquipmentCsv);
r.get('/components/csv', requirePermission('reports:view'), downloadComponentsCsv);
r.get('/borrowings/csv', requirePermission('reports:view'), downloadBorrowingsCsv);
r.get('/equipment/pdf', requirePermission('reports:view'), downloadEquipmentPdf);
r.get('/activity', requirePermission('activity:view'), listActivityLogs);

export default r;
