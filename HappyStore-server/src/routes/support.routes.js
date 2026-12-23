import { Router } from 'express';
import * as supportController from '../controllers/support.controller.js';
import { requireAuth, requireRole } from '../middlewares/auth.js';
import { validate } from '../middlewares/validate.js';
import {
  supportMessageSchema,
  supportUserParamSchema,
} from '../validators/support.schema.js';

const router = Router();
const adminOnly = [requireAuth, requireRole('admin')];
const customerOnly = [requireAuth, requireRole('customer')];

router.get('/messages', ...customerOnly, supportController.getCustomerMessages);
router.post(
  '/messages',
  ...customerOnly,
  validate(supportMessageSchema),
  supportController.createCustomerMessage
);
router.get(
  '/admin/conversations',
  ...adminOnly,
  supportController.getConversations
);
router.get(
  '/admin/conversations/:userId/messages',
  ...adminOnly,
  validate(supportUserParamSchema, 'params'),
  supportController.getAdminMessages
);
router.post(
  '/admin/conversations/:userId/messages',
  ...adminOnly,
  validate(supportUserParamSchema, 'params'),
  validate(supportMessageSchema),
  supportController.createAdminMessage
);

export default router;
