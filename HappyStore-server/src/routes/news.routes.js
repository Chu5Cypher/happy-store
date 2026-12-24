import { Router } from 'express';
import * as newsController from '../controllers/news.controller.js';
import { requireAuth, requireRole } from '../middlewares/auth.js';
import { validate } from '../middlewares/validate.js';
import { idParamSchema, newsSchema } from '../validators/news.schema.js';

const router = Router();
const adminOnly = [requireAuth, requireRole('admin')];

router.get('/', newsController.getPublished);
router.get('/admin', ...adminOnly, newsController.getAllForAdmin);
router.post('/', ...adminOnly, validate(newsSchema), newsController.create);
router.put(
  '/:id',
  ...adminOnly,
  validate(idParamSchema, 'params'),
  validate(newsSchema),
  newsController.update
);
router.delete(
  '/:id',
  ...adminOnly,
  validate(idParamSchema, 'params'),
  newsController.remove
);

export default router;
