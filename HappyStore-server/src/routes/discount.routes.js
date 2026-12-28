import { Router } from 'express';
import * as discountController from '../controllers/discount.controller.js';
import { requireAuth, requireRole } from '../middlewares/auth.js';
import { validate } from '../middlewares/validate.js';
import {
  discountSchema,
  discountStatusSchema,
  idParamSchema,
} from '../validators/discount.schema.js';

const router = Router();
const adminOnly = [requireAuth, requireRole('admin')];

router.get('/', discountController.getActive);
router.get('/admin', ...adminOnly, discountController.getAllForAdmin);
router.post(
  '/',
  ...adminOnly,
  validate(discountSchema),
  discountController.create
);
router.put(
  '/:id',
  ...adminOnly,
  validate(idParamSchema, 'params'),
  validate(discountSchema),
  discountController.update
);
router.patch(
  '/:id/status',
  ...adminOnly,
  validate(idParamSchema, 'params'),
  validate(discountStatusSchema),
  discountController.toggleStatus
);
router.delete(
  '/:id',
  ...adminOnly,
  validate(idParamSchema, 'params'),
  discountController.remove
);

export default router;
