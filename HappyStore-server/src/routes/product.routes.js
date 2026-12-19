import { Router } from 'express';
import * as productController from '../controllers/product.controller.js';
import { validate } from '../middlewares/validate.js';
import { requireAuth, requireRole } from '../middlewares/auth.js';
import {
  idParamSchema,
  productQuerySchema,
  productSchema,
} from '../validators/product.schema.js';

const router = Router();
const adminOnly = [requireAuth, requireRole('admin')];

router.get('/', validate(productQuerySchema, 'query'), productController.getAll);
router.get('/:id', validate(idParamSchema, 'params'), productController.getById);
router.post('/', ...adminOnly, validate(productSchema), productController.create);
router.put(
  '/:id',
  ...adminOnly,
  validate(idParamSchema, 'params'),
  validate(productSchema),
  productController.update
);
router.delete(
  '/:id',
  ...adminOnly,
  validate(idParamSchema, 'params'),
  productController.remove
);

export default router;
