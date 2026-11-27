import { Router } from 'express';
import fs from 'fs';
import path from 'path';
import multer from 'multer';
import { requireAuth } from '../../middleware/auth.middleware.js';
import { predictImage } from './ai.controller.js';

const uploadDir = path.resolve('uploads');
fs.mkdirSync(uploadDir, { recursive: true });

const upload = multer({
  dest: uploadDir,
  limits: {
    fileSize: 10 * 1024 * 1024, // 10 MB
  },
  fileFilter: (_req, file, cb) => {
    if (!file.mimetype?.startsWith('image/')) {
      const err = new Error('Only image files are allowed');
      err.status = 400;
      return cb(err);
    }
    return cb(null, true);
  },
});

const r = Router();

// Authenticate from headers BEFORE Multer streams the multipart body to disk.
r.post('/predict', requireAuth, upload.single('image'), predictImage);

r.use((err, _req, res, next) => {
  if (err instanceof multer.MulterError) {
    const message =
      err.code === 'LIMIT_FILE_SIZE'
        ? 'Image file exceeds the 10 MB size limit'
        : `Upload error: ${err.message}`;
    return res.status(400).json({ message });
  }
  if (err) {
    return res.status(err.status || 400).json({ message: err.message || 'File upload failed' });
  }
  return next();
});

export default r;
