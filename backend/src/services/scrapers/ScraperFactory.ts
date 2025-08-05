import { TokopediaScraper } from './tokopedia/TokopediaScraper';
import { ShopeeScraper } from './shopee/ShopeeScraper';
import { TikTokShopScraper } from './tiktok/TikTokShopScraper';
import { BukalapakScraper } from './bukalapak/BukalapakScraper';
import { BlibliScraper } from './blibli/BlibliScraper';
import { LazadaScraper } from './lazada/LazadaScraper';
import { BaseScraper, ScraperOptions } from './BaseScraper';

export type Marketplace = 'tokopedia' | 'shopee' | 'tiktok' | 'bukalapak' | 'blibli' | 'lazada';

type ScraperConstructor = new (options?: ScraperOptions) => BaseScraper;

export class ScraperFactory {
  private static scrapers: Map<Marketplace, ScraperConstructor> = new Map<Marketplace, ScraperConstructor>();
  
  // Initialize with default scrapers
  static {
    this.registerScraper('tokopedia', TokopediaScraper);
    this.registerScraper('shopee', ShopeeScraper as unknown as ScraperConstructor);
    this.registerScraper('tiktok', TikTokShopScraper as unknown as ScraperConstructor);
    this.registerScraper('bukalapak', BukalapakScraper as unknown as ScraperConstructor);
    this.registerScraper('blibli', BlibliScraper as unknown as ScraperConstructor);
    this.registerScraper('lazada', LazadaScraper as unknown as ScraperConstructor);
  }

  /**
   * Register a new scraper for a marketplace
   */
  public static registerScraper(
    marketplace: Marketplace,
    scraperClass: new (options?: ScraperOptions) => BaseScraper
  ) {
    this.scrapers.set(marketplace, scraperClass);
  }

  /**
   * Get a scraper instance for the specified marketplace
   */
  public static getScraper(
    marketplace: Marketplace,
    options?: ScraperOptions
  ): BaseScraper {
    const ScraperClass = this.scrapers.get(marketplace);
    
    if (!ScraperClass) {
      throw new Error(`No scraper found for marketplace: ${marketplace}`);
    }
    
    return new ScraperClass(options);
  }

  /**
   * Get a list of supported marketplaces
   */
  public static getSupportedMarketplaces(): Marketplace[] {
    return Array.from(this.scrapers.keys());
  }

  /**
   * Check if a marketplace is supported
   */
  public static isMarketplaceSupported(marketplace: string): marketplace is Marketplace {
    return this.scrapers.has(marketplace as Marketplace);
  }
}
