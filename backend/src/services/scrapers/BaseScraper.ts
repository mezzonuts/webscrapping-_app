import axios, { AxiosInstance, AxiosRequestConfig, AxiosResponse } from 'axios';
import { Product, ScraperConfig, SearchOptions } from './types';
import { ProxyConfig, ProxyService } from './proxy.service';

// Export types for external use
export type { Product, ScraperConfig, SearchOptions } from './types';

export interface ScraperOptions {
  proxyService?: any; // You might want to type this properly
  delayBetweenRequests?: number;
  maxRetries?: number;
  headers?: Record<string, string>;
  useProxy?: boolean;
  retryCount?: number;
  timeout?: number;
}

export interface ScrapedProduct extends Product {}

export interface ScraperConstructor {
  new (options?: ScraperOptions): BaseScraper;
}

export abstract class BaseScraper {
  protected axios: AxiosInstance;
  protected proxyService: ProxyService;
  protected options: ScraperOptions;

  constructor(
    protected readonly marketplace: string,
    options: ScraperOptions = {}
  ) {
    this.options = {
      useProxy: true,
      retryCount: 3,
      timeout: 30000,
      headers: {
        'User-Agent':
          'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/91.0.4472.124 Safari/537.36',
      },
      ...options,
    };

    this.axios = axios.create({
      timeout: this.options.timeout,
      headers: this.options.headers,
    });

    this.proxyService = new ProxyService();
  }

  protected async makeRequest(url: string, options: any = {}) {
    let lastError: Error | null = null;
    const maxRetries = this.options.retryCount || 3;

    for (let attempt = 1; attempt <= maxRetries; attempt++) {
      try {
        const requestConfig: any = { ...options };

        if (this.options.useProxy) {
          const proxy = this.proxyService.getNextProxy();
          if (proxy) {
            requestConfig.proxy = {
              host: proxy.host,
              port: proxy.port,
              auth: proxy.auth,
            };
          }
        }

        const response = await this.axios(url, requestConfig);
        return response.data;
      } catch (error: any) {
        lastError = error;
        console.error(
          `Attempt ${attempt} failed for ${url}:`,
          error.message
        );
        
        // Rotate proxy on failure
        if (this.options.useProxy) {
          this.proxyService.rotateProxy();
        }
        
        // Add delay between retries
        if (attempt < maxRetries) {
          await new Promise((resolve) => setTimeout(resolve, 1000 * attempt));
        }
      }
    }

    throw lastError || new Error(`Failed to fetch ${url} after ${maxRetries} attempts`);
  }

  abstract searchProducts(keyword: string, limit?: number): Promise<ScrapedProduct[]>;
  abstract getProductDetails(url: string): Promise<ScrapedProduct | null>;
}
