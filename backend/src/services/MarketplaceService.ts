import {
  BukalapakScraper,
  BlibliScraper,
  LazadaScraper,
  MarketplaceProduct,
  MarketplaceSearchResult,
  MarketplaceReview
} from './scrapers';

export type SupportedMarketplace = 'bukalapak' | 'blibli' | 'lazada';

const scraperMap = {
  bukalapak: new BukalapakScraper(),
  blibli: new BlibliScraper(),
  lazada: new LazadaScraper(),
};

export class MarketplaceService {
  static getScraper(marketplace: SupportedMarketplace) {
    const scraper = scraperMap[marketplace];
    if (!scraper) throw new Error(`Marketplace ${marketplace} not supported`);
    return scraper;
  }

  static async searchProducts(
    marketplace: SupportedMarketplace,
    query: string,
    options?: Record<string, any>
  ): Promise<MarketplaceSearchResult> {
    const scraper = this.getScraper(marketplace);
    return scraper.searchProducts(query, options);
  }

  static async getProductDetail(
    marketplace: SupportedMarketplace,
    urlOrId: string
  ): Promise<MarketplaceProduct> {
    const scraper = this.getScraper(marketplace);
    return scraper.getProductDetail(urlOrId);
  }

  static async getProductReviews(
    marketplace: SupportedMarketplace,
    productId: string,
    options?: Record<string, any>
  ): Promise<MarketplaceReview[]> {
    const scraper = this.getScraper(marketplace);
    return scraper.getProductReviews(productId, options);
  }
}
