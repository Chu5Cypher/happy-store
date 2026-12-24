import { Router } from 'express';
import * as reviewController from '../controllers/review.controller.js';
import { requireAuth, requireRole } from '../middlewares/auth.js';
import { validate } from '../middlewares/validate.js';
import {
  approvalSchema,
  idParamSchema,
  productIdParamSchema,
  reviewSchema,
} from '../validators/review.schema.js';

const router = Router();
const adminOnly = [requireAuth, requireRole('admin')];
const customerOnly = [requireAuth, requireRole('customer')];

router.get(
  '/products/:productId',
  validate(productIdParamSchema, 'params'),
  reviewController.getApprovedForProduct
);
router.post(
  '/products/:productId',
  ...customerOnly,
  validate(productIdParamSchema, 'params'),
  validate(reviewSchema),
  reviewController.create
);
router.get('/admin', ...adminOnly, reviewController.getAllForAdmin);
router.patch(
  '/:id/approval',
  ...adminOnly,
  validate(idParamSchema, 'params'),
  validate(approvalSchema),
  reviewController.setApproval
);
router.delete(
  '/:id',
  ...adminOnly,
  validate(idParamSchema, 'params'),
  reviewController.remove
);

export default router;
