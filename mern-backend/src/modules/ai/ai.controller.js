import axios from 'axios';
import FormData from 'form-data';
import fs from 'fs';

const AI_SERVICE_URL = process.env.AI_SERVICE_URL || 'http://localhost:5000/predict';

export async function predictImage(req, res) {
  if (!req.file) {
    return res.status(400).json({ message: 'No image file uploaded' });
  }

  try {
    const formData = new FormData();
    formData.append('image', fs.createReadStream(req.file.path), {
      filename: req.file.originalname || 'upload.jpg',
      contentType: req.file.mimetype || 'application/octet-stream',
    });

    const response = await axios.post(AI_SERVICE_URL, formData, {
      headers: {
        ...formData.getHeaders(),
      },
      timeout: 30000,
    });

    const payload = response.data || {};
    return res.json({
      prediction: payload.prediction ?? payload.class ?? payload.label ?? 'unknown',
      confidence: payload.confidence ?? 0,
      ...payload,
    });
  } catch (err) {
    console.error('AI predictImage error:', err.message);
    if (err.response) {
      return res.status(err.response.status || 502).json({
        message: err.response.data?.error || err.response.data?.message || 'AI prediction failed',
      });
    }
    return res.status(503).json({ message: 'AI classification service is unavailable' });
  } finally {
    if (req.file?.path) {
      await fs.promises.unlink(req.file.path).catch(() => {});
    }
  }
}
