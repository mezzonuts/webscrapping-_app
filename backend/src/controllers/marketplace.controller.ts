import { Request, Response } from 'express';
import { MarketplaceService, SupportedMarketplace } from '../services/MarketplaceService';

export const searchProducts = async (req: Request, res: Response) => {
  try {
    const { marketplace, query, ...options } = req.query;
    if (!marketplace || !query) {
      return res.status(400).json({ error: 'marketplace and query are required' });
    }
    const result = await MarketplaceService.searchProducts(
      marketplace as SupportedMarketplace,
      query as string,
      options
    );
    res.json(result);
  } catch (error) {
    res.status(500).json({ error: (error as Error).message });
  }
};

export const getProductDetail = async (req: Request, res: Response) => {
  try {
    const { marketplace, urlOrId } = req.query;
    if (!marketplace || !urlOrId) {
      return res.status(400).json({ error: 'marketplace and urlOrId are required' });
    }
    const result = await MarketplaceService.getProductDetail(
      marketplace as SupportedMarketplace,
      urlOrId as string
    );
    res.json(result);
  } catch (error) {
    res.status(500).json({ error: (error as Error).message });
  }
};

export const getProductReviews = async (req: Request, res: Response) => {
  try {
    const { marketplace, productId, ...options } = req.query;
    if (!marketplace || !productId) {
      return res.status(400).json({ error: 'marketplace and productId are required' });
    }
    const result = await MarketplaceService.getProductReviews(
      marketplace as SupportedMarketplace,
      productId as string,
      options
    );
    res.json(result);
  } catch (error) {
    res.status(500).json({ error: (error as Error).message });
  }
};
