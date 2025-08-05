import { MarketplaceScraper } from '../MarketplaceScraper';
import { MarketplaceProduct, MarketplaceSearchResult } from '../types/marketplace.types';

export class BukalapakScraper extends MarketplaceScraper {
  constructor() {
    super('bukalapak', 'https://www.bukalapak.com', 'https://api.bukalapak.com');
    this.headers = {
      ...this.headers,
      'authority': 'www.bukalapak.com',
      'x-requested-with': 'XMLHttpRequest',
    };
  }

  async searchProducts(query: string, options: any = {}): Promise<MarketplaceSearchResult> {
    const page = options.page || 1;
    const sortBy = options.sortBy || 'score';
    
    const searchUrl = `${this.apiUrl}/products`;
    const params = {
      search: {
        keywords: query,
        page: page,
        per_page: 40,
        sort: sortBy,
        ...(options.filters || {})
      }
    };

    try {
      const response = await this.fetchJson(searchUrl, { params });
      
      const products: MarketplaceProduct[] = response.data.map((item: any) => ({
        id: item.id,
        marketplace: 'bukalapak',
        originalId: item.id,
        name: item.name,
        price: this.extractPrice(item.price),
        originalPrice: this.extractPrice(item.original_price),
        discount: item.discount || 0,
        rating: item.rating?.average_rate || 0,
        reviewCount: item.review?.count || 0,
        sold: item.stats.sold,
        stock: item.stock,
        url: `${this.baseUrl}${item.url}`,
        imageUrl: item.images.large_urls[0],
        seller: {
          id: item.store.id,
          name: item.store.name,
          url: `${this.baseUrl}${item.store.url}`,
          city: item.store.address.city,
          isPowerBadge: item.store.is_power_badge,
          level: item.store.level.buka_realm,
        },
        isOfficialStore: item.store.official,
        isPreorder: item.preorder?.active || false,
        condition: item.condition === 'Baru' ? 'new' : 'used',
        stats: {
          viewCount: item.stats.view_count,
          soldCount: item.stats.sold,
          interestCount: item.stats.interest_count,
        },
        specifications: item.specs?.reduce((acc: Record<string, string>, spec: any) => ({
          ...acc,
          [spec.name]: spec.value
        }), {}) || {},
        description: item.description || '',
        rating: {
          average: item.rating?.average_rate || 0,
          totalRater: item.rating?.user_count || 0,
          stars: item.rating?.rating_details?.reduce((acc: any, curr: any) => ({
            ...acc,
            [curr.rating]: curr.count
          }), {}) || { 1: 0, 2: 0, 3: 0, 4: 0, 5: 0 }
        },
        reviews: [],
        breadcrumbs: item.category?.breadcrumb?.map((b: any) => b.name) || [],
        shipping: {
          freeShipping: item.shipping?.free_shong || false,
          sameDayDelivery: item.shipping?.same_day_delivery || false,
          instantDelivery: item.shipping?.instant_delivery || false,
          cashOnDelivery: item.shipping?.cash_on_delivery || false,
        },
        variants: item.variants?.map((v: any) => ({
          id: v.id,
          name: v.name,
          price: this.extractPrice(v.price),
          originalPrice: this.extractPrice(v.original_price),
          stock: v.stock,
          imageUrl: v.image_url,
          variantDetails: v.variant_details || {}
        })) || [],
        createdAt: item.created_at,
        updatedAt: item.updated_at
      }));

      return {
        products,
        totalResults: response.meta.total,
        currentPage: response.meta.current_page,
        totalPages: response.meta.last_page,
        query,
        filters: {
          price: {
            min: response.meta.filter.price.min,
            max: response.meta.filter.price.max
          },
          categories: response.meta.filter.categories?.map((c: any) => c.name) || [],
          locations: response.meta.filter.locations?.map((l: any) => l.name) || [],
        }
      };
    } catch (error) {
      console.error('Error searching Bukalapak products:', error);
      throw new Error(`Failed to search products: ${error.message}`);
    }
  }

  async getProductDetail(url: string): Promise<MarketplaceProduct> {
    try {
      // Extract product ID from URL
      const productId = this.extractProductId(url);
      const apiUrl = `${this.apiUrl}/products/${productId}`;
      
      const response = await this.fetchJson(apiUrl);
      const data = response.data;

      // Get product description
      const description = await this.getProductDescription(productId);
      
      // Get product reviews
      const reviews = await this.getProductReviews(productId, { limit: 10 });

      return {
        id: data.id,
        marketplace: 'bukalapak',
        originalId: data.id,
        name: data.name,
        price: this.extractPrice(data.price),
        originalPrice: this.extractPrice(data.original_price),
        discount: data.discount || 0,
        rating: data.rating?.average_rate || 0,
        reviewCount: data.review?.count || 0,
        sold: data.stats.sold,
        stock: data.stock,
        url: data.url ? this.normalizeUrl(data.url) : url,
        imageUrl: data.images.large_urls[0],
        seller: {
          id: data.store.id,
          name: data.store.name,
          url: this.normalizeUrl(data.store.url),
          city: data.store.address.city,
          isPowerBadge: data.store.is_power_badge,
          level: data.store.level.buka_realm,
        },
        isOfficialStore: data.store.official,
        isPreorder: data.preorder?.active || false,
        condition: data.condition === 'Baru' ? 'new' : 'used',
        stats: {
          viewCount: data.stats.view_count,
          soldCount: data.stats.sold,
          interestCount: data.stats.interest_count,
        },
        specifications: data.specs?.reduce((acc: Record<string, string>, spec: any) => ({
          ...acc,
          [spec.name]: spec.value
        }), {}) || {},
        description: description,
        rating: {
          average: data.rating?.average_rate || 0,
          totalRater: data.rating?.user_count || 0,
          stars: data.rating?.rating_details?.reduce((acc: any, curr: any) => ({
            ...acc,
            [curr.rating]: curr.count
          }), {}) || { 1: 0, 2: 0, 3: 0, 4: 0, 5: 0 }
        },
        reviews: reviews,
        breadcrumbs: data.category?.breadcrumb?.map((b: any) => b.name) || [],
        shipping: {
          freeShipping: data.shipping?.free_shong || false,
          sameDayDelivery: data.shipping?.same_day_delivery || false,
          instantDelivery: data.shipping?.instant_delivery || false,
          cashOnDelivery: data.shipping?.cash_on_delivery || false,
        },
        variants: data.variants?.map((v: any) => ({
          id: v.id,
          name: v.name,
          price: this.extractPrice(v.price),
          originalPrice: this.extractPrice(v.original_price),
          stock: v.stock,
          imageUrl: v.image_url,
          variantDetails: v.variant_details || {}
        })) || [],
        createdAt: data.created_at,
        updatedAt: data.updated_at
      };
    } catch (error) {
      console.error('Error getting Bukalapak product detail:', error);
      throw new Error(`Failed to get product detail: ${error.message}`);
    }
  }

  async getProductReviews(productId: string, options: any = {}): Promise<any[]> {
    const limit = options.limit || 10;
    const offset = options.offset || 0;
    
    try {
      const apiUrl = `${this.apiUrl}/products/${productId}/reviews`;
      const params = {
        limit,
        offset,
        sort: options.sort || 'newest',
        rating: options.rating || ''
      };

      const response = await this.fetchJson(apiUrl, { params });
      
      return response.data.map((review: any) => ({
        id: review.id,
        userName: review.user.name,
        userAvatar: review.user.avatar_url,
        rating: review.rating,
        comment: review.comment,
        createdAt: review.created_at,
        updatedAt: review.updated_at,
        images: review.images?.map((img: any) => ({
          url: img.url,
          thumbnailUrl: img.thumbnail_url
        })) || [],
        likes: review.likes_count,
        isBuyer: review.is_buyer,
        isVerifiedBuyer: review.is_verified_buyer,
        productVariant: review.product_variant,
        sellerReply: review.seller_reply ? {
          comment: review.seller_reply.comment,
          createdAt: review.seller_reply.created_at,
          updatedAt: review.seller_reply.updated_at
        } : null
      }));
    } catch (error) {
      console.error('Error getting Bukalapak product reviews:', error);
      return [];
    }
  }

  private async getProductDescription(productId: string): Promise<string> {
    try {
      const apiUrl = `${this.apiUrl}/p/${productId}/description`;
      const response = await this.fetchJson(apiUrl);
      return response.data.description || '';
    } catch (error) {
      console.error('Error getting product description:', error);
      return '';
    }
  }

  private extractProductId(url: string): string {
    // Extract product ID from various URL formats
    const patterns = [
      /\/p\/([a-zA-Z0-9]+)/,  // /p/abc123
      /\/products\/([a-zA-Z0-9]+)/,  // /products/abc123
      /([a-zA-Z0-9]{10,})/  // Any alphanumeric string of 10+ chars
    ];

    for (const pattern of patterns) {
      const match = url.match(pattern);
      if (match && match[1]) {
        return match[1];
      }
    }

    throw new Error('Could not extract product ID from URL');
  }
}
