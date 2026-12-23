import { Router } from 'express';
import { requireAuth, requireRole } from '../middlewares/auth.js';
import { listExistingImages } from '../services/imageLibrary.js';

const router = Router();

router.get('/', requireAuth, requireRole('admin'), async (_req, res) => {
  res.json({ images: await listExistingImages() });
});

export default router;
