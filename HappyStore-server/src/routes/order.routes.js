import { Router } from 'express';
import * as orderController from '../controllers/order.controller.js';
import { validate } from '../middlewares/validate.js';
import { idParamSchema } from '../validators/product.schema.js';
import { orderSchema } from '../validators/order.schema.js';

const router = Router();

router.post('/', validate(orderSchema), orderController.create);
router.get('/:id', validate(idParamSchema, 'params'), orderController.getById);

export default router;
