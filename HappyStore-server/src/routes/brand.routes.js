import { Router } from 'express';
import * as brandController from '../controllers/brand.controller.js';
import { requireAuth, requireRole } from '../middlewares/auth.js';

const router = Router();

router.get('/admin', requireAuth, requireRole('admin'), brandController.getAllForAdmin);
router.get('/', brandController.getAll);

export default router;
