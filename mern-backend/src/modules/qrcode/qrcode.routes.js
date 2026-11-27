import { Router } from 'express';
import { requireAuth } from '../../middleware/auth.middleware.js';
import { lookup } from './qrcode.controller.js';

const r = Router();

r.get('/lookup/:payload', requireAuth, lookup);

export default r;
