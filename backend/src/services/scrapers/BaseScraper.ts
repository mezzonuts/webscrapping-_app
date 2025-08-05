import { Product, ScraperConfig, SearchOptions } from './types';
import { ProxyService } from './proxy.service';
import { RequestQueue, RequestQueueOptions } from './RequestQueue';

// Export types for external use
export type { Product, ScraperConfig, SearchOptions } from './types';

export interface ScraperOptions extends RequestQueueOptions {
  headers?: Record<string, string>;
  timeout?: number;
}

export interface ScrapedProduct extends Product {}

export interface ScraperConstructor {
  new (options?: ScraperOptions): BaseScraper;
}

export abstract class BaseScraper {
  protected requestQueue: RequestQueue;
  protected options: ScraperOptions;

  constructor(
    protected readonly marketplace: string,
    options: ScraperOptions = {}
  ) {
    this.options = {
      useProxy: true,
      concurrency: 5,
      maxRetries: 3,
      delayBetweenRequests: 1000,
      timeout: 30000,
      headers: {
        'User-Agent':
          'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/91.0.4472.124 Safari/537.36',
      },
      ...options,
    };

    this.requestQueue = new RequestQueue({
      concurrency: this.options.concurrency,
      delayBetweenRequests: this.options.delayBetweenRequests,
      maxRetries: this.options.maxRetries,
      useProxy: this.options.useProxy,
      proxyService: new ProxyService(),
    });
  }

  protected async makeRequest(url: string, options: any = {}) {
    return this.requestQueue.add(url, {
      ...options,
      headers: this.options.headers,
      timeout: this.options.timeout,
    });
  }

  abstract searchProducts(keyword: string, limit?: number): Promise<ScrapedProduct[]>;
  abstract getProductDetails(url: string): Promise<ScrapedProduct | null>;
}
