import { Router } from 'express';
import * as orderController from '../controllers/order.controller.js';
import { requireAuth, requireRole } from '../middlewares/auth.js';
import { validate } from '../middlewares/validate.js';
import { idParamSchema } from '../validators/product.schema.js';
import { orderSchema } from '../validators/order.schema.js';

const router = Router();

router.use(requireAuth);
router.post('/', validate(orderSchema), orderController.create);
router.get('/my', orderController.getMine);
router.get('/admin', requireRole('admin'), orderController.getAllForAdmin);
router.post(
  '/:id/resend-receipt',
  requireRole('admin'),
  validate(idParamSchema, 'params'),
  orderController.resendReceipt
);
router.get('/:id', validate(idParamSchema, 'params'), orderController.getById);

export default router;
