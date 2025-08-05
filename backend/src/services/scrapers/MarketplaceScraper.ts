import axios, { AxiosInstance } from 'axios';
import { ProxyService } from './proxy.service';
import { MarketplaceProduct, MarketplaceSearchResult } from './types/marketplace.types';

export abstract class MarketplaceScraper {
  protected name: string;
  protected baseUrl: string;
  protected apiUrl: string;
  protected axios: AxiosInstance;
  protected proxyService: ProxyService;
  protected headers: Record<string, string>;

  constructor(marketplaceName: string, baseUrl: string, apiUrl: string = '') {
    this.name = marketplaceName;
    this.baseUrl = baseUrl;
    this.apiUrl = apiUrl || baseUrl;
    this.proxyService = ProxyService.getInstance();
    
    this.axios = axios.create({
      timeout: 30000,
      headers: {
        'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/91.0.4472.124 Safari/537.36',
        'Accept': 'text/html,application/xhtml+xml,application/xml;q=0.9,image/webp,*/*;q=0.8',
        'Accept-Language': 'en-US,en;q=0.5',
        'Referer': this.baseUrl,
      },
    });

    // Add request interceptor for proxy rotation
    this.axios.interceptors.request.use(async (config) => {
      const proxy = await this.proxyService.getNextProxy();
      if (proxy) {
        config.httpsAgent = proxy.agent;
        config.proxy = false;
      }
      return config;
    });

    // Add response interceptor for error handling
    this.axios.interceptors.response.use(
      (response) => response,
      async (error) => {
        if (error.response?.status === 429 || error.code === 'ECONNABORTED') {
          // Rotate proxy on rate limit or timeout
          await this.proxyService.banProxy(this.axios.defaults.httpsAgent);
          const config = error.config;
          return this.axios(config);
        }
        return Promise.reject(error);
      }
    );
  }

  // Abstract methods to be implemented by each marketplace
  abstract searchProducts(query: string, options?: any): Promise<MarketplaceSearchResult>;
  abstract getProductDetail(url: string): Promise<MarketplaceProduct>;
  abstract getProductReviews(productId: string, options?: any): Promise<any>;
  
  // Common utility methods
  protected async fetchPage(url: string, options: any = {}): Promise<string> {
    try {
      const response = await this.axios.get(url, {
        ...options,
        responseType: 'text',
      });
      return response.data;
    } catch (error) {
      console.error(`Error fetching ${url}:`, error.message);
      throw new Error(`Failed to fetch page: ${error.message}`);
    }
  }

  protected async fetchJson(url: string, options: any = {}): Promise<any> {
    try {
      const response = await this.axios.get(url, {
        ...options,
        headers: {
          ...this.headers,
          'Accept': 'application/json',
          ...options.headers,
        },
      });
      return response.data;
    } catch (error) {
      console.error(`Error fetching JSON from ${url}:`, error.message);
      throw new Error(`Failed to fetch JSON: ${error.message}`);
    }
  }

  protected delay(ms: number): Promise<void> {
    return new Promise(resolve => setTimeout(resolve, ms));
  }

  protected extractPrice(priceStr: string): number {
    if (!priceStr) return 0;
    // Remove all non-numeric characters except decimal point and comma
    const numericString = priceStr.replace(/[^0-9,.]/g, '');
    // Replace comma with dot for proper float parsing
    const normalized = numericString.replace(/\./g, '').replace(',', '.');
    return parseFloat(normalized) || 0;
  }

  protected normalizeUrl(url: string): string {
    if (!url) return '';
    if (url.startsWith('http')) return url;
    return `${this.baseUrl}${url.startsWith('/') ? '' : '/'}${url}`;
  }
}
