import { Request, Response } from 'express';
import { ScraperFactory } from '../services/scrapers/ScraperFactory';
import { validationResult } from 'express-validator';

export class ScraperController {
  /**
   * Search products across multiple marketplaces
   */
  public async searchProducts(req: Request, res: Response) {
    try {
      // Validate request
      const errors = validationResult(req);
      if (!errors.isEmpty()) {
        return res.status(400).json({ errors: errors.array() });
      }

      const { 
        keyword, 
        marketplaces = ['tokopedia'], 
        limit = 20,
        minPrice,
        maxPrice,
        location,
        sortBy = 'relevancy',
      } = req.body;

      // Validate marketplaces
      const invalidMarketplaces = marketplaces.filter(
        (m: string) => !ScraperFactory.isMarketplaceSupported(m)
      );

      if (invalidMarketplaces.length > 0) {
        return res.status(400).json({
          error: `Unsupported marketplaces: ${invalidMarketplaces.join(', ')}`,
          supportedMarketplaces: ScraperFactory.getSupportedMarketplaces(),
        });
      }

      // Scrape products from each marketplace in parallel
      const scrapePromises = marketplaces.map(async (marketplace: string) => {
        try {
          const scraper = ScraperFactory.getScraper(marketplace as any);
          const products = await scraper.searchProducts(keyword, limit);
          
          // Apply additional filters
          let filteredProducts = products;
          
          if (minPrice) {
            filteredProducts = filteredProducts.filter(p => p.price >= minPrice);
          }
          
          if (maxPrice) {
            filteredProducts = filteredProducts.filter(p => p.price <= maxPrice);
          }
          
          if (location) {
            filteredProducts = filteredProducts.filter(
              p => p.sellerLocation?.toLowerCase().includes(location.toLowerCase())
            );
          }
          
          // Sort products
          if (sortBy === 'price_asc') {
            filteredProducts.sort((a, b) => a.price - b.price);
          } else if (sortBy === 'price_desc') {
            filteredProducts.sort((a, b) => b.price - a.price);
          } else if (sortBy === 'rating') {
            filteredProducts.sort((a, b) => (b.rating || 0) - (a.rating || 0));
          }
          
          return {
            marketplace,
            products: filteredProducts,
            count: filteredProducts.length,
          };
        } catch (error) {
          console.error(`Error scraping ${marketplace}:`, error);
          return {
            marketplace,
            error: `Failed to scrape ${marketplace}`,
            products: [],
            count: 0,
          };
        }
      });

      const results = await Promise.all(scrapePromises);
      
      // Combine all products
      const allProducts = results.flatMap(r => r.products);
      const totalCount = results.reduce((sum, r) => sum + r.count, 0);
      
      res.json({
        success: true,
        data: {
          results,
          totalCount,
          allProducts,
        },
      });
    } catch (error) {
      console.error('Error in searchProducts:', error);
      res.status(500).json({
        success: false,
        error: 'Internal server error',
      });
    }
  }

  /**
   * Get product details from a specific URL
   */
  public async getProductDetails(req: Request, res: Response) {
    try {
      const { url } = req.body;
      
      if (!url) {
        return res.status(400).json({
          success: false,
          error: 'URL is required',
        });
      }

      // Determine marketplace from URL
      let marketplace: string | null = null;
      
      if (url.includes('tokopedia.com')) {
        marketplace = 'tokopedia';
      } else if (url.includes('shopee.co.id')) {
        marketplace = 'shopee';
      } else if (url.includes('tiktok.com')) {
        marketplace = 'tiktok';
      } else if (url.includes('bukalapak.com')) {
        marketplace = 'bukalapak';
      } else if (url.includes('blibli.com')) {
        marketplace = 'blibli';
      }
      
      if (!marketplace || !ScraperFactory.isMarketplaceSupported(marketplace)) {
        return res.status(400).json({
          success: false,
          error: 'Unsupported marketplace or invalid URL',
          supportedMarketplaces: ScraperFactory.getSupportedMarketplaces(),
        });
      }

      const scraper = ScraperFactory.getScraper(marketplace);
      const product = await scraper.getProductDetails(url);
      
      if (!product) {
        return res.status(404).json({
          success: false,
          error: 'Product not found',
        });
      }
      
      res.json({
        success: true,
        data: product,
      });
    } catch (error) {
      console.error('Error in getProductDetails:', error);
      res.status(500).json({
        success: false,
        error: 'Failed to fetch product details',
      });
    }
  }

  /**
   * Get supported marketplaces
   */
  public getSupportedMarketplaces(_req: Request, res: Response) {
    res.json({
      success: true,
      data: ScraperFactory.getSupportedMarketplaces(),
    });
  }
}
