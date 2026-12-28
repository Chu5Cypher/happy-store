import { Router } from 'express';
import * as accountController from '../controllers/account.controller.js';
import { requireAuth } from '../middlewares/auth.js';

const router = Router();
const auth = [requireAuth];

router.get('/cart', ...auth, accountController.getMyCart);
router.put('/cart', ...auth, accountController.updateMyCart);
router.get('/wishlist', ...auth, accountController.getMyWishlist);
router.put('/wishlist', ...auth, accountController.updateMyWishlist);

export default router;