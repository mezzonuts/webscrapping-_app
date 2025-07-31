import { BaseScraper } from '../BaseScraper';
// Define Product and ScraperConfig interfaces locally since we can't import them
interface Product {
  id: string;
  name: string;
  price: number;
  originalPrice: number;
  discount: number;
  rating: number;
  reviewCount: number;
  sellerName: string;
  sellerLocation: string;
  imageUrl: string;
  productUrl: string;
  marketplace: string;
  keyword?: string;
  timestamp: string;
  description?: string;
  categories?: string[];
  images?: string[];
  specifications?: Record<string, string>;
}

interface ScraperConfig {
  name: string;
  baseUrl: string;
  searchEndpoint: string;
  productEndpoint: string;
  headers: Record<string, string>;
}
import axios, { AxiosError, AxiosRequestConfig, AxiosResponse } from 'axios';
import { ProxyService } from '../proxy.service';

// Define Shopee specific types
interface ShopeeSearchResponse {
  data: {
    items?: Array<{
      itemid: number;
      shopid: number;
      name: string;
      price: number;
      price_before_discount?: number;
      item_rating?: {
        rating_star: number;
        rating_count: Array<{ total: number }>;
      };
      image: string;
      shop_name?: string;
      shop_location?: string;
    }>;
  };
}

interface ShopeeProductResponse {
  data: {
    item: {
      itemid: number;
      shopid: number;
      name: string;
      price: number;
      price_before_discount: number;
      item_rating?: {
        rating_star: number;
        rating_count: number[];
      };
      image: string;
      shop_name?: string;
      shop_location?: string;
      description?: string;
      categories?: Array<{ display_name: string }>;
      images?: string[];
      attributes?: Array<{ name: string; value: string }>;
    };
  };
}

interface ShopeeConfig extends ScraperConfig {
  name: 'shopee';
  baseUrl: string;
  searchEndpoint: string;
  productEndpoint: string;
  headers: Record<string, string>;
}

export class ShopeeScraper extends BaseScraper {
  private readonly BASE_URL = 'https://shopee.co.id';
  
  protected config: ShopeeConfig = {
    name: 'shopee',
    baseUrl: 'https://shopee.co.id',
    searchEndpoint: '/api/v4/search/search_items',
    productEndpoint: '/api/v4/item/get',
    headers: {
      'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/91.0.4472.124 Safari/537.36',
      'Referer': 'https://shopee.co.id/',
      'Accept': 'application/json',
      'Accept-Language': 'en-US,en;q=0.9,id;q=0.8',
      'X-Requested-With': 'XMLHttpRequest',
      'X-API-SOURCE': 'pc',
    },
  };
  private readonly SEARCH_URL = 'https://shopee.co.id/api/v4/search/search_items';
  private readonly PRODUCT_DETAIL_URL = 'https://shopee.co.id/api/v4/item/get';

  constructor(proxyService?: any) {
    // Use ShopeeConfig type to ensure type safety
    const config: ShopeeConfig = {
      name: 'shopee',
      baseUrl: 'https://shopee.co.id',
      searchEndpoint: '/api/v4/search/search_items',
      productEndpoint: '/api/v4/item/get',
      headers: {
        'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/91.0.4472.124 Safari/537.36',
        'Referer': 'https://shopee.co.id/',
        'Accept': 'application/json',
        'Accept-Language': 'en-US,en;q=0.9,id;q=0.8',
        'X-Requested-With': 'XMLHttpRequest',
        'X-API-SOURCE': 'pc',
      },
    };
    
    // Initialize with the config
    super(config as unknown as string, proxyService);
    
    // Set the config with proper type
    this.config = config;
  }

  async searchProducts(keyword: string, options: any = {}): Promise<Product[]> {
    try {
      const { limit = 20, page = 0, sortBy = 'relevancy' } = options;
      
      const params = {
        by: 'relevancy',
        keyword: keyword,
        limit: limit,
        newest: page * limit,
        order: 'desc',
        page_type: 'search',
        scenario: 'PAGE_OTHERS',
        version: 2,
      };

      const response = await this.makeRequest<ShopeeSearchResponse>(this.SEARCH_URL, {
        method: 'GET',
        params,
      });

      if (!response.data || !response.data.items) {
        throw new Error('Invalid response format from Shopee API');
      }

      const products: Product[] = [];
      const items = response.data.items || [];
      
      // Process each item
      for (const item of items) {
        try {
          const product = await this.parseProduct(item);
          products.push(product);
        } catch (error) {
          const errorMessage = error instanceof Error ? error.message : 'Unknown error';
          console.error(`Error processing product: ${errorMessage}`);
          continue;
        }
      }

      return products;
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : 'Unknown error';
      console.error('Error in Shopee searchProducts:', errorMessage);
      throw error;
    }
  }

  async getProductDetails(url: string): Promise<Product> {
    try {
      // Extract item ID and shop ID from URL
      const urlParts = url.split('.');
      const itemId = urlParts[urlParts.length - 1];
      const shopId = urlParts[urlParts.length - 2];

      if (!itemId || !shopId) {
        throw new Error('Invalid Shopee product URL format');
      }

      const response = await this.makeRequest<ShopeeProductResponse>(this.PRODUCT_DETAIL_URL, {
        method: 'GET',
        params: {
          itemid: itemId,
          shopid: shopId,
        },
      });

      if (!response?.data?.item) {
        throw new Error('Invalid response format from Shopee product API');
      }

      return this.parseProductDetail(response.data);
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : 'Unknown error';
      console.error('Error in Shopee getProductDetails:', errorMessage);
      throw error;
    }
  }

  private async parseProduct(item: any): Promise<Product> {
    try {
      if (!item || typeof item !== 'object') {
        throw new Error('Invalid item data');
      }

      const itemId = item.itemid?.toString();
      const shopId = item.shopid?.toString();
      const name = item.name || 'No Name';
      const price = item.price ? Number(item.price) / 100000 : 0; // Convert to actual price
      const priceBeforeDiscount = item.price_before_discount 
        ? Number(item.price_before_discount) / 100000 
        : price;
      
      const discount = priceBeforeDiscount > price 
        ? Math.round(((priceBeforeDiscount - price) / priceBeforeDiscount) * 100) 
        : 0;

      const rating = item.item_rating?.rating_star ? Number(item.item_rating.rating_star) : 0;
      const reviewCount = item.item_rating?.rating_count?.[0]?.total 
        ? Number(item.item_rating.rating_count[0].total) 
        : 0;

      const imageUrl = item.image 
        ? `https://cf.shopee.co.id/file/${item.image}_tn` 
        : '';
      
      const productUrl = itemId && shopId 
        ? `${this.BASE_URL}/i.${shopId}.${itemId}` 
        : '';

      return {
        id: itemId || 'unknown',
        name: name,
        price: price,
        originalPrice: priceBeforeDiscount,
        discount: discount,
        rating: rating,
        reviewCount: reviewCount,
        imageUrl: imageUrl,
        productUrl: productUrl,
        marketplace: 'shopee',
        sellerName: item.shop_name || 'Unknown Shop',
        sellerLocation: item.shop_location || 'Indonesia',
        timestamp: new Date().toISOString(),
      };
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : 'Failed to parse product';
      console.error('Error in parseProduct:', errorMessage);
      throw new Error(`Product parsing failed: ${errorMessage}`);
    }
  }

  private parseProductDetail(data: any): Product {
    try {
      if (!data?.item) {
        throw new Error('Invalid product data');
      }

      const item = data.item;
      const itemId = item.itemid?.toString() || 'unknown';
      const shopId = item.shopid?.toString() || '';
      const name = item.name || 'No Name';
      const price = item.price ? Number(item.price) / 100000 : 0; // Convert to actual price
      const priceBeforeDiscount = item.price_before_discount 
        ? Number(item.price_before_discount) / 100000 
        : price;
      
      const discount = priceBeforeDiscount > price && priceBeforeDiscount > 0
        ? Math.round(((priceBeforeDiscount - price) / priceBeforeDiscount) * 100) 
        : 0;

      const rating = item.item_rating?.rating_star ? Number(item.item_rating.rating_star) : 0;
      const reviewCount = Array.isArray(item.item_rating?.rating_count) 
        ? item.item_rating.rating_count.reduce((sum: number, r: any) => sum + (Number(r?.total) || 0), 0)
        : 0;

      const imageUrl = item.image 
        ? `https://cf.shopee.co.id/file/${item.image}` 
        : '';
      
      const images = Array.isArray(item.images) 
        ? item.images.map((img: string) => `https://cf.shopee.co.id/file/${img}`)
        : [];
      
      if (imageUrl && !images.includes(imageUrl)) {
        images.unshift(imageUrl);
      }

      const categories = Array.isArray(item.categories)
        ? item.categories.map((cat: any) => cat?.display_name || '').filter(Boolean)
        : [];

      const specifications = this.extractSpecifications(item.attributes || []);
      const productUrl = shopId && itemId 
        ? `${this.BASE_URL}/i.${shopId}.${itemId}`
        : '';

      return {
        id: itemId,
        name: name,
        price: price,
        originalPrice: priceBeforeDiscount,
        discount: discount,
        rating: rating,
        reviewCount: reviewCount,
        imageUrl: imageUrl,
        productUrl: productUrl,
        marketplace: 'shopee',
        sellerName: item.shop_name || 'Unknown Shop',
        sellerLocation: item.shop_location || 'Indonesia',
        description: item.description || '',
        categories: categories,
        images: images,
        specifications: specifications,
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
        marketplace: 'shopee',
        sellerName: '',
        sellerLocation: '',
        description: 'Failed to load product details',
        timestamp: new Date().toISOString(),
      };
    }
  }

  private extractSpecifications(attributes: unknown): Record<string, string> {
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

  /**
   * Make an HTTP request with retry logic for rate limiting
   */
  protected async makeRequest<T = any>(
    url: string, 
    options: AxiosRequestConfig = {},
    retries = 3
  ): Promise<T> {
    try {
      // Add timestamp to bypass cache
      const timestamp = Date.now();
      const separator = url.includes('?') ? '&' : '?';
      const finalUrl = `${url}${separator}_=${timestamp}`;
      
      // Ensure axios instance is initialized
      if (!this.axios) {
        throw new Error('Axios instance is not initialized');
      }
      
      const response = await this.axios.request<T>({
        ...options,
        url: finalUrl,
        headers: {
          ...this.config.headers,
          ...options.headers,
        },
      });
      
      return response.data;
    } catch (error: unknown) {
      if (retries > 0 && axios.isAxiosError(error) && error.response?.status === 429) {
        // Rate limited, wait and retry with exponential backoff
        const backoffTime = Math.pow(2, 4 - retries) * 1000; // 2s, 4s, 8s
        await new Promise(resolve => setTimeout(resolve, backoffTime));
        return this.makeRequest<T>(url, options, retries - 1);
      }
      
      if (error instanceof Error) {
        const errorMessage = `Request to ${url} failed: ${error.message}`;
        console.error(errorMessage);
        throw new Error(errorMessage);
      }
      
      throw new Error('An unknown error occurred during the request');
    }
  }
}
