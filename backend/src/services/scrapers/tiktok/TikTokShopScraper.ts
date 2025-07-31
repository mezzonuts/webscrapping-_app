import { BaseScraper, ScraperOptions } from '../BaseScraper';
import { Product, ScraperConfig, SearchOptions } from '../types';
import axios, { AxiosError, AxiosRequestConfig, AxiosResponse } from 'axios';
import { ProxyService } from '../proxy.service';
import { TikTokSearchResponse, TikTokProductResponse } from './types';

// TikTok Shop specific types are now imported from './types'

export class TikTokShopScraper extends BaseScraper {
  protected readonly marketplace = 'tiktok_shop';
  private readonly SEARCH_URL = 'https://www.tiktok.com/api/search/item';
  private readonly PRODUCT_DETAIL_URL = 'https://www.tiktok.com/api/product/detail';
  private readonly BASE_URL = 'https://www.tiktok.com';

  constructor(options: ScraperOptions = {}) {
    super('tiktok_shop', {
      ...options,
      headers: {
        'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/91.0.4472.124 Safari/537.36',
        'Referer': 'https://www.tiktok.com/shop',
        'Accept': 'application/json',
        'Accept-Language': 'en-US,en;q=0.9,id;q=0.8',
        ...(options.headers || {})
      }
    });
  }

  async searchProducts(keyword: string, limit: number = 20): Promise<Product[]> {
    try {
      const params = {
        keyword,
        count: limit,
        offset: 0, // BaseScraper doesn't support pagination directly
        sort_type: 0, // Default to relevancy
      };

      const response = await this.makeRequest<TikTokSearchResponse>(
        this.SEARCH_URL,
        { params }
      );

      if (!response.data?.products) {
        return [];
      }

      const products = await Promise.all(
        response.data.products.map(item => this.parseProduct(item))
      );

      return products.filter(Boolean) as Product[];
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : 'Failed to search products';
      console.error('Error in searchProducts:', errorMessage);
      throw new Error(`Search failed: ${errorMessage}`);
    }
  }

  async getProductDetails(url: string): Promise<Product> {
    try {
      // Extract product ID from URL
      const productId = this.extractProductId(url);
      if (!productId) {
        throw new Error('Invalid product URL');
      }

      const response = await this.makeRequest<{ data: any }>(
        `${this.PRODUCT_DETAIL_URL}?product_id=${productId}`
      );

      if (!response.data?.product) {
        throw new Error('Product not found');
      }

      return this.parseProductDetail({ data: { product: response.data.product } });
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : 'Failed to get product details';
      console.error('Error in getProductDetails:', errorMessage);
      throw new Error(`Failed to get product details: ${errorMessage}`);
    }
  }

  private async parseProduct(item: any): Promise<Product> {
    try {
      if (!item || typeof item !== 'object') {
        throw new Error('Invalid item data');
      }

      const productId = item.id?.toString() || 'unknown';
      const productUrl = `${this.BASE_URL}/@${item.shop?.shop_name || 'shop'}/product/${productId}`;
      const price = item.price?.min_sale_price || 0;
      const originalPrice = item.price?.min_original_price || price;
      const discount = originalPrice > price && originalPrice > 0
        ? Math.round(((originalPrice - price) / originalPrice) * 100)
        : 0;

      return {
        id: productId,
        name: item.title || 'No Title',
        price,
        originalPrice,
        discount,
        rating: item.rating_star || 0,
        reviewCount: item.review_count || 0,
        sellerName: item.shop?.shop_name || 'Unknown Shop',
        sellerLocation: item.shop?.location || 'Indonesia',
        imageUrl: item.images?.[0] || '',
        productUrl,
        marketplace: 'tiktok_shop',
        timestamp: new Date().toISOString(),
        images: item.images || [],
      };
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : 'Failed to parse product';
      console.error('Error in parseProduct:', errorMessage);
      throw new Error(`Product parsing failed: ${errorMessage}`);
    }
  }

  private parseProductDetail(response: TikTokProductResponse): Product {
    try {
      const product = response.data?.product;
      
      if (!product) {
        throw new Error('Invalid product data');
      }
      const productId = product.id?.toString() || 'unknown';
      const productUrl = `${this.BASE_URL}/@${product.shop?.shop_name || 'shop'}/product/${productId}`;
      const price = product.price?.min_sale_price || 0;
      const originalPrice = product.price?.min_original_price || price;
      const discount = originalPrice > price && originalPrice > 0
        ? Math.round(((originalPrice - price) / originalPrice) * 100)
        : 0;

      return {
        id: productId,
        name: product.title || 'No Title',
        price,
        originalPrice,
        discount,
        rating: product.rating_star || 0,
        reviewCount: product.review_count || 0,
        sellerName: product.shop?.shop_name || 'Unknown Shop',
        sellerLocation: product.shop?.location || 'Indonesia',
        imageUrl: product.images?.[0] || '',
        productUrl,
        description: product.description || '',
        categories: product.categories?.map(cat => cat.name) || [],
        images: product.images || [],
        specifications: this.extractSpecifications(product.attributes || []),
        marketplace: 'tiktok_shop',
        timestamp: new Date().toISOString(),
      };
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : 'Failed to parse product details';
      console.error('Error in parseProductDetail:', errorMessage);
      
      // Return a minimal valid product object in case of error
      return {
        id: 'error',
        name: 'Error loading product',
        price: 0,
        originalPrice: 0,
        discount: 0,
        rating: 0,
        reviewCount: 0,
        imageUrl: '',
        productUrl: '',
        marketplace: 'tiktok_shop',
        sellerName: '',
        sellerLocation: '',
        description: 'Failed to load product details',
        timestamp: new Date().toISOString(),
      };
    }
  }

  private extractSpecifications(attributes: any[]): Record<string, string> {
    try {
      if (!attributes || !Array.isArray(attributes)) return {};
      
      const specs: Record<string, string> = {};
      
      for (const attr of attributes) {
        try {
          if (attr && typeof attr === 'object' && 'name' in attr && 'value' in attr) {
            const name = String(attr.name || '').trim();
            const value = String(attr.value || '').trim();
            
            if (name && value) {
              specs[name] = value;
            }
          }
        } catch (error) {
          console.warn('Skipping invalid attribute:', error);
          continue;
        }
      }
      
      return specs;
    } catch (error) {
      console.error('Error extracting specifications:', error);
      return {};
    }
  }

  private extractProductId(url: string): string | null {
    try {
      if (!url || typeof url !== 'string') {
        return null;
      }

      // Remove any query parameters and hash fragments
      const cleanUrl = url.split(/[?#]/)[0];
      
      // Try to match various TikTok URL patterns
      const patterns = [
        /\/(?:video|product)\/(\d+)/, // /video/123 or /product/123
        /\/\w+\/?(?:\?.*)?[&?]id=(\d+)/, // /something?id=123
        /[&?]id=(\d+)/, // id=123 in query params
        /(\d{10,})/ // Just a long number (10+ digits)
      ];

      for (const pattern of patterns) {
        const match = cleanUrl.match(pattern);
        if (match && match[1]) {
          return match[1];
        }
      }

      // If no pattern matched, try to extract the last numeric ID from the URL
      const lastNumberMatch = cleanUrl.match(/(\d+)(?=[^/]*$)/);
      if (lastNumberMatch && lastNumberMatch[1]) {
        return lastNumberMatch[1];
      }

      return null;
    } catch (error) {
      console.error('Error extracting product ID from URL:', error);
      return null;
    }
  }

  private mapSortOption(sortBy?: string): number {
    switch (sortBy) {
      case 'price_asc':
        return 1; // Price low to high
      case 'price_desc':
        return 2; // Price high to low
      case 'newest':
        return 3; // Newest
      case 'rating':
        return 4; // Top rated
      case 'sales':
        return 5; // Best selling
      case 'relevancy':
      default:
        return 0; // Relevancy (default)
    }
  }

  protected async makeRequest<T>(
    url: string, 
    options: AxiosRequestConfig = {},
    retries = 3
  ): Promise<T> {
    try {
      const timestamp = Date.now();
      const separator = url.includes('?') ? '&' : '?';
      const finalUrl = `${url}${separator}_t=${timestamp}`;
      
      // Use the axios instance from BaseScraper
      const response = await this.axios.request<T>({
        ...options,
        url: finalUrl,
        headers: {
          ...options.headers,
        },
      });
      
      return response.data;
    } catch (error: unknown) {
      if (retries > 0 && axios.isAxiosError(error) && error.response?.status === 429) {
        const backoffTime = Math.pow(2, 4 - retries) * 1000;
        await new Promise(resolve => setTimeout(resolve, backoffTime));
        return this.makeRequest<T>(url, options, retries - 1);
      }
      if (error instanceof Error) {
        console.error(`Request to ${url} failed: ${error.message}`);
        throw new Error(`Request to ${url} failed: ${error.message}`);
      }
      throw new Error('An unknown error occurred during the request');
    }
  }
}
