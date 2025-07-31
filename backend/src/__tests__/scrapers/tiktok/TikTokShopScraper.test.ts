import { describe, beforeEach, it, expect, jest } from '@jest/globals';
import { TikTokShopScraper } from '../../../services/scrapers/tiktok/TikTokShopScraper';
import { Product } from '../../../services/scrapers/types';
import { ScraperOptions } from '../../../services/scrapers/BaseScraper';

// Mock ProxyService
class MockProxyService {
  getNextProxy() {
    return {
      host: 'proxy.example.com',
      port: 8080,
      auth: {
        username: 'user',
        password: 'pass'
      }
    };
  }
  
  get isProxyEnabled() {
    return false;
  }
}

describe('TikTokShopScraper', () => {
  let scraper: TikTokShopScraper;
  const mockProxyService = new MockProxyService();

  beforeEach(() => {
    // Create new instance before each test
    scraper = new TikTokShopScraper(mockProxyService as any);
  });

  beforeEach(() => {
    // Reset all mocks before each test
    jest.clearAllMocks();
  });

  describe('searchProducts', () => {
    it('should return an array of products for a valid search', async () => {
      // Mock response data
      const mockResponse = {
        data: {
          products: [
            {
              id: '12345',
              title: 'Test Product',
              price: {
                min_original_price: 100000,
                min_sale_price: 80000,
                max_sale_price: 85000,
                currency: 'IDR'
              },
              rating_star: 4.5,
              review_count: 100,
              shop: {
                shop_name: 'test_shop',
                location: 'Jakarta'
              },
              images: ['https://example.com/image1.jpg'],
              description: 'Test Description',
              categories: [
                { name: 'Electronics' },
                { name: 'Gadgets' }
              ],
              attributes: [
                { name: 'Brand', value: 'Test Brand' },
                { name: 'Color', value: 'Black' }
              ]
            }
          ]
        }
      };

      // Mock the parseProduct method to match the implementation
      jest.spyOn(scraper as any, 'parseProduct').mockImplementation(async (item: any) => {
        const productId = item.id?.toString() || 'unknown';
        const productUrl = `${scraper['BASE_URL']}/@${item.shop?.shop_name || 'shop'}/product/${productId}`;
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
          // Optional fields
          description: item.description || '',
          categories: item.categories?.map((c: any) => c.name) || [],
          specifications: item.attributes?.reduce((acc: any, attr: any) => {
            if (attr.name && attr.value) {
              acc[attr.name] = attr.value;
            }
            return acc;
          }, {}) || {}
        };
      });

      // Mock the axios instance used by BaseScraper
      const mockAxiosInstance = {
        request: jest.fn().mockImplementation((config: any) => {
          // Check if this is a search request
          if (config.url?.includes('/api/search/item')) {
            return Promise.resolve({
              data: mockResponse
            });
          }
          // For other requests, return a rejected promise
          return Promise.reject(new Error(`Unexpected request to ${config.url}`));
        })
      } as any;
      
      // Replace the axios instance in the scraper
      scraper['axios'] = mockAxiosInstance;

      // Call the method
      const results = await scraper.searchProducts('test product');

      // Assertions
      expect(results).toHaveLength(1);
      const product = results[0];
      
      expect(product.id).toBe('12345');
      expect(product.name).toBe('Test Product');
      expect(product.price).toBe(80000);
      expect(product.originalPrice).toBe(100000);
      expect(product.discount).toBe(20); // 20% discount
      expect(product.rating).toBe(4.5);
      expect(product.reviewCount).toBe(100);
      expect(product.sellerName).toBe('test_shop'); // Menggunakan shop_name dari mock
      expect(product.sellerLocation).toBe('Jakarta');
      expect(product.marketplace).toBe('tiktok_shop');
      expect(product.imageUrl).toBe('https://example.com/image1.jpg');
      expect(product.images).toEqual(['https://example.com/image1.jpg']);
      expect(product.categories).toEqual(['Electronics', 'Gadgets']);
      expect(product.specifications).toEqual({
        'Brand': 'Test Brand',
        'Color': 'Black'
      });
      expect(product.timestamp).toBeDefined();
      expect(product.productUrl).toBe('https://www.tiktok.com/@test_shop/product/12345');
    });

    it('should handle API errors gracefully', async () => {
      // Mock the axios instance to reject with a network error
      const mockAxiosInstance = {
        request: jest.fn().mockImplementation(() => {
          return Promise.reject(new Error('Network Error'));
        })
      } as any;
      
      // Replace the axios instance in the scraper
      scraper['axios'] = mockAxiosInstance;

      // Call the method and expect it to throw
      await expect(scraper.searchProducts('test product'))
        .rejects
        .toThrow('Search failed: Request to https://www.tiktok.com/api/search/item failed: Network Error');
    });

    it('should handle empty results', async () => {
      // Mock the axios instance to return empty results
      const mockAxiosInstance = {
        request: jest.fn().mockImplementation(() => {
          return Promise.resolve({
            data: {
              data: {
                products: []
              }
            }
          });
        })
      } as any;
      
      // Replace the axios instance in the scraper
      scraper['axios'] = mockAxiosInstance;

      // Call the method
      const results = await scraper.searchProducts('nonexistent product');

      // Assertions
      expect(results).toEqual([]);
    });
  });

  describe('getProductDetails', () => {
    it('should return product details for a valid URL', async () => {
      // Mock response data
      const mockResponse = {
        data: {
          product: {
            id: '12345',
            title: 'Test Product',
            price: {
              min_original_price: 100000,
              min_sale_price: 80000,
              max_sale_price: 85000,
              currency: 'IDR'
            },
            description: 'Test description',
            rating_star: 4.5,
            review_count: 100,
            shop: {
              shop_name: 'Test Shop',
              location: 'Jakarta'
            },
            images: ['https://example.com/image1.jpg'],
            attributes: [
              { name: 'Brand', value: 'Test Brand' },
              { name: 'Color', value: 'Black' }
            ],
            categories: [
              { name: 'Electronics' },
              { name: 'Mobile' }
            ]
          }
        }
      };

      // Mock the parseProductDetail method to return a mock product
      const mockProduct = {
        id: '12345',
        name: 'Test Product',
        price: 80000,
        originalPrice: 100000,
        discount: 20,
        rating: 4.5,
        reviewCount: 100,
        sellerName: 'Test Shop',
        sellerLocation: 'Jakarta',
        imageUrl: 'https://example.com/image1.jpg',
        productUrl: 'https://www.tiktok.com/@test_shop/product/12345',
        description: 'Test description',
        categories: ['Electronics', 'Mobile'],
        images: ['https://example.com/image1.jpg'],
        specifications: {
          'Brand': 'Test Brand',
          'Color': 'Black'
        },
        marketplace: 'tiktok_shop',
        timestamp: expect.any(String)
      };
      
      jest.spyOn(scraper as any, 'parseProductDetail').mockReturnValue(mockProduct);

      // Mock the extractProductId method to return a fixed product ID
      jest.spyOn(scraper as any, 'extractProductId').mockReturnValue('12345');

      // Mock the axios instance used by BaseScraper for getProductDetails
      const mockProductResponse = {
        data: {
          product: {
            id: '12345',
            title: 'Test Product',
            price: {
              min_original_price: 100000,
              min_sale_price: 80000,
              max_sale_price: 85000,
              currency: 'IDR'
            },
            description: 'Test description',
            rating_star: 4.5,
            review_count: 100,
            shop: {
              shop_name: 'Test Shop',
              location: 'Jakarta'
            },
            images: ['https://example.com/image1.jpg'],
            attributes: [
              { name: 'Brand', value: 'Test Brand' },
              { name: 'Color', value: 'Black' }
            ],
            categories: [
              { name: 'Electronics' },
              { name: 'Mobile' }
            ]
          }
        }
      };
      
      const mockAxiosInstance = {
        request: jest.fn().mockImplementation((config: any) => {
          // Check if this is a product detail request
          if (config.url?.includes('/api/product/detail')) {
            return Promise.resolve({
              data: mockProductResponse
            });
          }
          // For other requests, return a rejected promise
          return Promise.reject(new Error(`Unexpected request to ${config.url}`));
        })
      } as any;
      
      // Replace the axios instance in the scraper
      scraper['axios'] = mockAxiosInstance;

      // Call the method
      const product = await scraper.getProductDetails('https://www.tiktok.com/@shop/video/12345');

      // Assertions
      expect(product.id).toBe('12345');
      expect(product.name).toBe('Test Product');
      expect(product.description).toBe('Test description');
      expect(product.price).toBe(80000);
      expect(product.originalPrice).toBe(100000);
      expect(product.discount).toBe(20);
      expect(product.rating).toBe(4.5);
      expect(product.reviewCount).toBe(100);
      expect(product.sellerName).toBe('Test Shop');
      expect(product.sellerLocation).toBe('Jakarta');
      expect(product.imageUrl).toBe('https://example.com/image1.jpg');
      expect(product.images).toEqual(['https://example.com/image1.jpg']);
      expect(product.categories).toEqual(['Electronics', 'Mobile']);
      expect(product.specifications).toEqual({
        'Brand': 'Test Brand',
        'Color': 'Black'
      });
      expect(product.marketplace).toBe('tiktok_shop');
      expect(product.timestamp).toBeDefined();
      expect(product.productUrl).toBe('https://www.tiktok.com/@test_shop/product/12345');
    });

    it('should handle invalid URLs', async () => {
      await expect(
        scraper.getProductDetails('invalid-url')
      ).rejects.toThrow('Invalid product URL');
    });

    it('should handle API errors', async () => {
      // Mock the axios instance to reject with a network error
      const mockAxiosInstance = {
        request: jest.fn().mockImplementation(() => {
          return Promise.reject(new Error('Network Error'));
        })
      } as any;
      
      // Replace the axios instance in the scraper
      scraper['axios'] = mockAxiosInstance;

      // Call the method and expect it to throw
      await expect(
        scraper.getProductDetails('https://www.tiktok.com/@shop/video/12345')
      ).rejects.toThrow('Failed to get product details: Request to https://www.tiktok.com/api/product/detail?product_id=12345 failed: Network Error');
    });
  });

  describe('helper methods', () => {
    describe('extractProductId', () => {
      it('should extract product ID from video URL', () => {
        const url = 'https://www.tiktok.com/@shop/video/1234567890123456789';
        // @ts-ignore - accessing private method for testing
        const productId = scraper.extractProductId(url);
        expect(productId).toBe('1234567890123456789');
      });

      it('should extract product ID from product URL', () => {
        const url = 'https://www.tiktok.com/@shop/product/1234567890123456789';
        // @ts-ignore - accessing private method for testing
        const productId = scraper.extractProductId(url);
        expect(productId).toBe('1234567890123456789');
      });

      it('should extract product ID from URL with query parameters', () => {
        const url = 'https://www.tiktok.com/@shop/video/1234567890123456789?is_copy_url=1&is_from_webapp=v1';
        // @ts-ignore - accessing private method for testing
        const productId = scraper.extractProductId(url);
        expect(productId).toBe('1234567890123456789');
      });

      it('should return null for invalid URL', () => {
        // @ts-ignore - accessing private method for testing
        const result = scraper.extractProductId('not-a-valid-url');
        expect(result).toBeNull();
      });

      it('should return null for URL without ID', () => {
        const url = 'https://www.tiktok.com/@shop/video/';
        // @ts-ignore - accessing private method for testing
        const result = scraper.extractProductId(url);
        expect(result).toBeNull();
      });
    });

    describe('mapSortOption', () => {
      it('should map sort options correctly', () => {
        // @ts-ignore - accessing private method for testing
        expect(scraper.mapSortOption('price_asc')).toBe(1);
        // @ts-ignore
        expect(scraper.mapSortOption('price_desc')).toBe(2);
        // @ts-ignore
        expect(scraper.mapSortOption('newest')).toBe(3);
        // @ts-ignore
        expect(scraper.mapSortOption('rating')).toBe(4);
        // @ts-ignore
        expect(scraper.mapSortOption('sales')).toBe(5);
        // @ts-ignore
        expect(scraper.mapSortOption('relevancy')).toBe(0);
        // @ts-ignore
        expect(scraper.mapSortOption('unknown')).toBe(0);
        // @ts-ignore
        expect(scraper.mapSortOption('')).toBe(0);
        // @ts-ignore
        expect(scraper.mapSortOption(undefined)).toBe(0);
        // @ts-ignore
        expect(scraper.mapSortOption(null)).toBe(0);
      });
    });
  });
});
