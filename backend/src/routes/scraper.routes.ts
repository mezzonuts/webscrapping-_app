import { Router } from 'express';
import { body, query } from 'express-validator';
import { ScraperController } from '@/controllers/scraper.controller';
import { authenticate } from '@/middleware/auth.middleware';
import { roleMiddleware } from '@/middleware/role.middleware';

const router = Router();
const scraperController = new ScraperController();

// Search products across marketplaces
router.post(
  '/search',
  [
    authenticate,
    roleMiddleware(['user', 'admin']),
    body('keyword').trim().notEmpty().withMessage('Keyword is required'),
    body('marketplaces')
      .optional({ checkFalsy: true })
      .isArray()
      .withMessage('Marketplaces must be an array'),
    body('limit')
      .optional({ checkFalsy: true })
      .isInt({ min: 1, max: 100 })
      .withMessage('Limit must be between 1 and 100'),
    body('minPrice')
      .optional({ checkFalsy: true })
      .isNumeric()
      .withMessage('Min price must be a number'),
    body('maxPrice')
      .optional({ checkFalsy: true })
      .isNumeric()
      .withMessage('Max price must be a number'),
  ],
  scraperController.searchProducts
);

// Get product details from URL
router.post(
  '/product-details',
  [
    authenticate,
    roleMiddleware(['user', 'admin']),
    body('url').isURL().withMessage('Valid URL is required'),
  ],
  scraperController.getProductDetails
);

// Get supported marketplaces
router.get(
  '/marketplaces',
  [authenticate, roleMiddleware(['user', 'admin'])],
  scraperController.getSupportedMarketplaces
);

export default router;
