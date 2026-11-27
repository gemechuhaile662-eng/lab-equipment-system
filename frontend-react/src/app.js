import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import morgan from 'morgan';
import dotenv from 'dotenv';
dotenv.config();

import authRoutes from './modules/auth/auth.routes.js';

const app = express();

app.use(helmet());
app.use(cors());
app.use(express.json());
app.use(morgan('dev'));

// 1. Add the health check route
app.get('/api/health', (req, res) => res.json({ ok: true }));

// 2. Mount the auth routes
app.use('/api/auth', authRoutes);

export default app;