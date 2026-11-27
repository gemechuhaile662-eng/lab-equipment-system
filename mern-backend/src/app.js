import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import morgan from 'morgan';
import dotenv from 'dotenv';
dotenv.config();

import authRoutes from './modules/auth/auth.routes.js';
import equipmentRoutes from './modules/equipment/equipment.routes.js';
import componentsRoutes from './modules/components/components.routes.js';
import usersRoutes from './modules/users/users.routes.js';
import labsRoutes from './modules/labs/labs.routes.js';
import borrowingRoutes from './modules/borrowing/borrowing.routes.js';
import stockRoutes from './modules/stock/stock.routes.js';
import maintenanceRoutes from './modules/maintenance/maintenance.routes.js';
import suppliersRoutes from './modules/suppliers/suppliers.routes.js';
import settingsRoutes from './modules/settings/settings.routes.js';
import reportsRoutes from './modules/reports/reports.routes.js';
import qrcodeRoutes from './modules/qrcode/qrcode.routes.js';
import aiRoutes from './modules/ai/ai.routes.js';
import { checkDbHealth } from './config/db.js';

const app = express();
app.use(helmet());
app.use(cors());
app.use(express.json());
app.use(morgan('dev'));

app.get('/api/health', async (_req, res) => {
  try {
    const status = await checkDbHealth();
    res.json(status);
  } catch (err) {
    res.status(503).json({ ok: false, db: 'disconnected', message: err.message });
  }
});

app.use('/api/auth', authRoutes);
app.use('/api/equipment', equipmentRoutes);
app.use('/api/components', componentsRoutes);
app.use('/api/users', usersRoutes);
app.use('/api/labs', labsRoutes);
app.use('/api/borrowing', borrowingRoutes);
app.use('/api/stock', stockRoutes);
app.use('/api/maintenance', maintenanceRoutes);
app.use('/api/suppliers', suppliersRoutes);
app.use('/api/settings', settingsRoutes);
app.use('/api/reports', reportsRoutes);
app.use('/api/qrcode', qrcodeRoutes);
app.use('/api/ai', aiRoutes);

app.use((err, _req, res, _next) => {
  console.error('Unhandled server error:', err);
  res.status(err.status || 500).json({ message: err.message || 'Internal server error' });
});

export default app;
