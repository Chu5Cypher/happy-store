import { Router } from 'express';
import * as bannerController from '../controllers/banner.controller.js';
import { requireAuth, requireRole } from '../middlewares/auth.js';
import { validate } from '../middlewares/validate.js';
import {
  bannerSchema,
  idParamSchema,
} from '../validators/banner.schema.js';

const router = Router();
const adminOnly = [requireAuth, requireRole('admin')];

router.get('/', bannerController.getAll);
router.get('/admin', ...adminOnly, bannerController.getAllForAdmin);
router.post(
  '/',
  ...adminOnly,
  validate(bannerSchema),
  bannerController.create
);
router.put(
  '/:id',
  ...adminOnly,
  validate(idParamSchema, 'params'),
  validate(bannerSchema),
  bannerController.update
);
router.delete(
  '/:id',
  ...adminOnly,
  validate(idParamSchema, 'params'),
  bannerController.remove
);

export default router;
