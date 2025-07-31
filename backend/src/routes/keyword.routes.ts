import { Router } from 'express';
import * as keywordController from '../controllers/keyword.controller';
import { authenticate, authorize } from '../middleware/auth.middleware';
import { 
  validate, 
  createKeywordValidation, 
  updateKeywordValidation, 
  bulkImportValidation,
  exportValidation
} from '../middleware/validation.middleware';

const router = Router();

// Apply authentication middleware to all routes
router.use(authenticate);

// GET /api/keywords - Get all keywords with pagination and filters
router.get('/', keywordController.getKeywords);

// GET /api/keywords/export - Export keywords in various formats (json, csv)
router.get('/export', validate(exportValidation), keywordController.exportKeywords);

// POST /api/keywords - Create a new keyword
router.post('/', validate(createKeywordValidation), keywordController.createKeyword);

// POST /api/keywords/import - Bulk import keywords
router.post('/import', validate(bulkImportValidation), keywordController.bulkImportKeywords);

// GET /api/keywords/:id - Get a single keyword by ID
router.get('/:id', keywordController.getKeywordById);

// PUT /api/keywords/:id - Update a keyword
router.put('/:id', validate(updateKeywordValidation), keywordController.updateKeyword);

// DELETE /api/keywords/:id - Delete a keyword
router.delete('/:id', keywordController.deleteKeyword);

// Admin-only routes
router.use(authorize(['ADMIN']));

// Add any admin-only keyword routes here

// Export the router
export default router;
