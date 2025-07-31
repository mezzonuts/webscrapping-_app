import { Request, Response } from 'express';
import { prisma } from '../utils/prisma';
import { AuthenticatedRequest } from '../middleware/auth.middleware';

export const createKeyword = async (req: AuthenticatedRequest, res: Response) => {
  try {
    const { value, category, description } = req.body;
    const userId = req.user?.id;

    if (!userId) {
      return res.status(401).json({ error: 'Unauthorized' });
    }

    // Validate input
    if (!value || typeof value !== 'string') {
      return res.status(400).json({ error: 'Keyword value is required' });
    }

    // Check if keyword already exists
    const existingKeyword = await prisma.keyword.findUnique({
      where: { value },
    });

    if (existingKeyword) {
      return res.status(400).json({ error: 'Keyword already exists' });
    }

    // Create new keyword
    const keyword = await prisma.keyword.create({
      data: {
        value,
        category: category || null,
        description: description || null,
        createdBy: userId,
      },
    });

    res.status(201).json(keyword);
  } catch (error) {
    console.error('Create keyword error:', error);
    res.status(500).json({ error: 'Failed to create keyword' });
  }
};

export const getKeywords = async (req: AuthenticatedRequest, res: Response) => {
  try {
    const { 
      page = '1', 
      limit = '10', 
      search = '',
      category = '',
      isActive = ''
    } = req.query;

    const pageNum = parseInt(page as string, 10);
    const limitNum = parseInt(limit as string, 10);
    const skip = (pageNum - 1) * limitNum;

    // Build filter
    const where: any = {};
    
    if (search) {
      where.OR = [
        { value: { contains: search as string, mode: 'insensitive' } },
        { description: { contains: search as string, mode: 'insensitive' } },
      ];
    }
    
    if (category) {
      where.category = { equals: category as string, mode: 'insensitive' };
    }
    
    if (isActive === 'true' || isActive === 'false') {
      where.isActive = isActive === 'true';
    }

    // Get paginated keywords
    const [keywords, total] = await Promise.all([
      prisma.keyword.findMany({
        where,
        skip,
        take: limitNum,
        orderBy: { createdAt: 'desc' },
        include: {
          user: {
            select: {
              id: true,
              name: true,
              email: true,
            },
          },
        },
      }),
      prisma.keyword.count({ where }),
    ]);

    res.json({
      data: keywords,
      meta: {
        total,
        page: pageNum,
        limit: limitNum,
        totalPages: Math.ceil(total / limitNum),
      },
    });
  } catch (error) {
    console.error('Get keywords error:', error);
    res.status(500).json({ error: 'Failed to fetch keywords' });
  }
};

export const getKeywordById = async (req: AuthenticatedRequest, res: Response) => {
  try {
    const { id } = req.params;

    const keyword = await prisma.keyword.findUnique({
      where: { id },
      include: {
        user: {
          select: {
            id: true,
            name: true,
            email: true,
          },
        },
      },
    });

    if (!keyword) {
      return res.status(404).json({ error: 'Keyword not found' });
    }

    res.json(keyword);
  } catch (error) {
    console.error('Get keyword by ID error:', error);
    res.status(500).json({ error: 'Failed to fetch keyword' });
  }
};

export const updateKeyword = async (req: AuthenticatedRequest, res: Response) => {
  try {
    const { id } = req.params;
    const { value, category, description, isActive } = req.body;
    const userId = req.user?.id;

    if (!userId) {
      return res.status(401).json({ error: 'Unauthorized' });
    }

    // Check if keyword exists
    const existingKeyword = await prisma.keyword.findUnique({
      where: { id },
    });

    if (!existingKeyword) {
      return res.status(404).json({ error: 'Keyword not found' });
    }

    // Check if the new value already exists
    if (value && value !== existingKeyword.value) {
      const duplicateKeyword = await prisma.keyword.findUnique({
        where: { value },
      });

      if (duplicateKeyword) {
        return res.status(400).json({ error: 'Keyword with this value already exists' });
      }
    }

    // Update keyword
    const updatedKeyword = await prisma.keyword.update({
      where: { id },
      data: {
        value: value !== undefined ? value : existingKeyword.value,
        category: category !== undefined ? category : existingKeyword.category,
        description: description !== undefined ? description : existingKeyword.description,
        isActive: isActive !== undefined ? isActive : existingKeyword.isActive,
      },
    });

    res.json(updatedKeyword);
  } catch (error) {
    console.error('Update keyword error:', error);
    res.status(500).json({ error: 'Failed to update keyword' });
  }
};

export const deleteKeyword = async (req: AuthenticatedRequest, res: Response) => {
  try {
    const { id } = req.params;
    const userId = req.user?.id;

    if (!userId) {
      return res.status(401).json({ error: 'Unauthorized' });
    }

    // Check if keyword exists
    const keyword = await prisma.keyword.findUnique({
      where: { id },
    });

    if (!keyword) {
      return res.status(404).json({ error: 'Keyword not found' });
    }

    // Only allow admin or the creator to delete
    const isAdmin = req.user?.role === 'ADMIN';
    const isCreator = keyword.createdBy === userId;

    if (!isAdmin && !isCreator) {
      return res.status(403).json({ error: 'Not authorized to delete this keyword' });
    }

    // Delete keyword
    await prisma.keyword.delete({
      where: { id },
    });

    res.json({ message: 'Keyword deleted successfully' });
  } catch (error) {
    console.error('Delete keyword error:', error);
    res.status(500).json({ error: 'Failed to delete keyword' });
  }
};

export const bulkImportKeywords = async (req: AuthenticatedRequest, res: Response) => {
  try {
    const { keywords } = req.body;
    const userId = req.user?.id;

    if (!userId) {
      return res.status(401).json({ error: 'Unauthorized' });
    }

    if (!Array.isArray(keywords) || keywords.length === 0) {
      return res.status(400).json({ error: 'Keywords array is required' });
    }

    // Define types for keyword input
    interface KeywordInput {
      value: string;
      category?: string;
      description?: string;
    }

    // Validate each keyword
    const validKeywords: Array<{
      value: string;
      category: string | null;
      description: string | null;
      createdBy: string;
    }> = [];
    
    const invalidKeywords: any[] = [];

    for (const kw of keywords) {
      if (typeof kw === 'string' && kw.trim()) {
        validKeywords.push({
          value: kw.trim(),
          category: null,
          description: null,
          createdBy: userId,
        });
      } else if (typeof kw === 'object' && kw !== null && 'value' in kw && typeof kw.value === 'string' && kw.value.trim()) {
        const keyword = kw as KeywordInput;
        validKeywords.push({
          value: keyword.value.trim(),
          category: keyword.category?.trim() || null,
          description: keyword.description?.trim() || null,
          createdBy: userId,
        });
      } else {
        invalidKeywords.push(kw);
      }
    }

    if (validKeywords.length === 0) {
      return res.status(400).json({ 
        error: 'No valid keywords provided',
        invalidKeywords,
      });
    }

    // Check for duplicates in the database
    const existingKeywords = await prisma.keyword.findMany({
      where: {
        value: {
          in: validKeywords.map(kw => kw.value),
        },
      },
      select: {
        value: true,
      },
    });

    const existingValues = new Set(existingKeywords.map((kw: { value: string }) => kw.value));
    const newKeywords = validKeywords.filter((kw: { value: string }) => !existingValues.has(kw.value));

    if (newKeywords.length === 0) {
      return res.status(400).json({
        message: 'All keywords already exist',
        duplicates: validKeywords.map(kw => kw.value),
        invalidKeywords,
      });
    }

    // Create new keywords
    const createdKeywords = await prisma.keyword.createMany({
      data: newKeywords,
      skipDuplicates: true,
    });

    res.status(201).json({
      message: 'Keywords imported successfully',
      imported: createdKeywords.count,
      duplicates: validKeywords.length - newKeywords.length,
      invalid: invalidKeywords.length,
      invalidKeywords,
    });
  } catch (error) {
    console.error('Bulk import keywords error:', error);
    res.status(500).json({ error: 'Failed to import keywords' });
  }
};

export const exportKeywords = async (req: AuthenticatedRequest, res: Response) => {
  try {
    const { format = 'json' } = req.query;
    const userId = req.user?.id;

    if (!userId) {
      return res.status(401).json({ error: 'Unauthorized' });
    }

    // Get all keywords
    const keywords = await prisma.keyword.findMany({
      where: {
        OR: [
          { createdBy: userId },
          { isActive: true },
        ],
      },
      orderBy: { createdAt: 'desc' },
    });

    if (format === 'csv') {
      // Define type for keyword export
      interface KeywordExport {
        value: string;
        category: string | null;
        description: string | null;
        isActive: boolean;
      }

      // Convert to CSV
      const header = 'value,category,description,isActive\n';
      const csv = keywords.map((kw: KeywordExport) => 
        `"${kw.value.replace(/"/g, '\"\"')}"` + `,` + `"${kw.category || ''}"` + `,` + `"${kw.description || ''}"` + `,${kw.isActive}`
      ).join('\n');
      
      res.setHeader('Content-Type', 'text/csv');
      res.setHeader('Content-Disposition', 'attachment; filename=keywords-export.csv');
      return res.send(header + csv);
    }

    // Default to JSON
    res.json(keywords);
  } catch (error) {
    console.error('Export keywords error:', error);
    res.status(500).json({ error: 'Failed to export keywords' });
  }
};
