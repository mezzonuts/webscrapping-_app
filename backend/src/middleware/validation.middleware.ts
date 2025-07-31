import { Request, Response, NextFunction, RequestHandler } from 'express';
import { validationResult, ValidationChain, body, query } from 'express-validator';
import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

// Type guard to check if a value is a ValidationChain
const isValidationChain = (x: any): x is ValidationChain => {
  return x && typeof x.run === 'function' && typeof x.optional === 'function';
};

export const validate = (validations: (ValidationChain | RequestHandler)[]) => {
  return async (req: Request, res: Response, next: NextFunction) => {
    // Run all validations
    for (const validation of validations) {
      if (isValidationChain(validation)) {
        // Handle express-validator chains
        await validation.run(req);
      } else if (typeof validation === 'function') {
        // Handle regular middleware functions
        const result = await new Promise((resolve) => {
          const nextFunc = (err?: any) => resolve(err);
          validation(req, res, nextFunc);
        });
        
        // If middleware returned an error, return it
        if (result) {
          return res.status(400).json({ 
            error: 'Validation failed',
            message: result instanceof Error ? result.message : 'Invalid request',
          });
        }
      }
    }

    // Check for validation errors
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ 
        error: 'Validation failed',
        errors: errors.array(),
      });
    }

    next();
  };
};

// Validation rules
export const createKeywordValidation = [
  body('value')
    .trim()
    .notEmpty().withMessage('Keyword value is required')
    .isLength({ min: 2, max: 100 }).withMessage('Keyword must be between 2 and 100 characters')
    .custom(async (value) => {
      const keyword = await prisma.keyword.findUnique({
        where: { value },
      });
      if (keyword) {
        throw new Error('Keyword already exists');
      }
      return true;
    }),
  body('category')
    .optional()
    .trim()
    .isLength({ max: 100 }).withMessage('Category must be less than 100 characters'),
  body('description')
    .optional()
    .trim()
    .isLength({ max: 500 }).withMessage('Description must be less than 500 characters'),
];

export const updateKeywordValidation = [
  body('value')
    .optional()
    .trim()
    .isLength({ min: 2, max: 100 }).withMessage('Keyword must be between 2 and 100 characters')
    .custom(async (value, { req }) => {
      if (!value) return true;
      
      const keyword = await prisma.keyword.findFirst({
        where: {
          value,
          id: { not: req.params?.id },
        },
      });
      
      if (keyword) {
        throw new Error('Keyword already exists');
      }
      
      return true;
    }),
  body('category')
    .optional()
    .trim()
    .isLength({ max: 100 }).withMessage('Category must be less than 100 characters'),
  body('description')
    .optional()
    .trim()
    .isLength({ max: 500 }).withMessage('Description must be less than 500 characters'),
  body('isActive')
    .optional()
    .isBoolean().withMessage('isActive must be a boolean'),
];

export const bulkImportValidation = [
  body('keywords')
    .isArray({ min: 1, max: 1000 }).withMessage('Keywords must be an array with 1 to 1000 items')
    .custom((keywords) => {
      if (!Array.isArray(keywords)) return false;
      
      return keywords.every((kw) => {
        if (typeof kw === 'string') return kw.trim().length > 0;
        if (typeof kw === 'object' && kw !== null) {
          return kw.value && typeof kw.value === 'string' && kw.value.trim().length > 0;
        }
        return false;
      });
    }).withMessage('Each keyword must be a non-empty string or an object with a value property'),
];

export const exportValidation = [
  (req: Request, res: Response, next: NextFunction) => {
    const { format } = req.query;
    
    if (format && format !== 'json' && format !== 'csv') {
      return res.status(400).json({
        error: 'Invalid format parameter. Must be either json or csv',
      });
    }
    
    next();
  },
];
