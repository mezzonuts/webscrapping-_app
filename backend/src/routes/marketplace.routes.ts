import { Router } from 'express';
import * as marketplaceController from '../controllers/marketplace.controller';

const router = Router();

// Search productsouter.get('/search', marketplaceController.searchProducts);
// Get product detail
router.get('/detail', marketplaceController.getProductDetail);
// Get product reviews
router.get('/reviews', marketplaceController.getProductReviews);

export default router;
