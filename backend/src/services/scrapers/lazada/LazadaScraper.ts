import { MarketplaceScraper } from '../MarketplaceScraper';
import { MarketplaceProduct, MarketplaceSearchResult } from '../types/marketplace.types';

export class LazadaScraper extends MarketplaceScraper {
  private readonly API_BASE = 'https://www.lazada.co.id/glow-mt';
  
  constructor() {
    super('lazada', 'https://www.lazada.co.id');
    this.headers = {
      ...this.headers,
      'authority': 'www.lazada.co.id',
      'x-requested-with': 'XMLHttpRequest',
      'x-api-source': 'pc',
      'x-csrf-token': 'undefined',
      'x-umidtoken': 'undefined',
    };
  }

  async searchProducts(query: string, options: any = {}): Promise<MarketplaceSearchResult> {
    const page = options.page || 1;
    const sortBy = options.sortBy || 'relevancy';
    
    const searchUrl = `${this.API_BASE}/search/search`;
    const params = {
      q: query,
      page: page,
      sort: sortBy,
      ...(options.categoryId && { category: options.categoryId }),
      ...(options.brandId && { brand: options.brandId }),
      ...(options.sellerId && { seller: options.sellerId }),
      ...(options.ratingFilter && { rating: options.ratingFilter }),
      ...(options.priceRange && { price: options.priceRange }),
      ...(options.location && { location: options.location }),
      ...(options.shippingType && { shippingType: options.shippingType }),
      ...(options.isMall && { isMall: options.isMall }),
      ...(options.isFreeShipping && { isFreeShipping: options.isFreeShipping }),
      ...(options.isDiscount && { isDiscount: options.isDiscount }),
    };

    try {
      const response = await this.fetchJson(searchUrl, { params });
      
      const products: MarketplaceProduct[] = response.data.products.map((item: any) => ({
        id: item.id,
        marketplace: 'lazada',
        originalId: item.id,
        name: item.name,
        price: this.extractPrice(item.price),
        originalPrice: this.extractPrice(item.originalPrice || item.price),
        discount: item.discount || 0,
        rating: item.ratingScore || 0,
        reviewCount: item.reviewCount || 0,
        sold: item.sold || 0,
        stock: item.stock || 0,
        url: this.normalizeUrl(item.url || item.productUrl),
        imageUrl: item.image || item.imageUrl || '',
        seller: {
          id: item.sellerId || '',
          name: item.shopName || item.sellerName || '',
          url: this.normalizeUrl(item.shopUrl || item.sellerUrl || ''),
          city: item.location || '',
          isPowerBadge: item.sellerBadge === 'MALL' || item.sellerBadge === 'FLAGSHIP',
          level: item.sellerBadge || '',
        },
        isOfficialStore: item.sellerBadge === 'MALL' || item.sellerBadge === 'FLAGSHIP',
        isPreorder: item.isPreOrder || false,
        condition: item.condition?.toLowerCase() || 'new',
        stats: {
          viewCount: item.viewCount,
          soldCount: item.sold,
          interestCount: item.interestCount,
        },
        specifications: item.specs || {},
        description: item.description || '',
        rating: {
          average: item.ratingScore || 0,
          totalRater: item.ratingCount || 0,
          stars: item.ratingBreakdown || { 1: 0, 2: 0, 3: 0, 4: 0, 5: 0 }
        },
        reviews: [],
        breadcrumbs: item.categories || [],
        shipping: {
          freeShipping: item.freeShipping || false,
          sameDayDelivery: item.sameDayDelivery || false,
          instantDelivery: item.instantDelivery || false,
          cashOnDelivery: item.cod || false,
        },
        variants: item.skus?.map((v: any) => ({
          id: v.id,
          name: v.name,
          price: this.extractPrice(v.price),
          originalPrice: this.extractPrice(v.originalPrice || v.price),
          stock: v.stock || 0,
          imageUrl: v.image || '',
          variantDetails: v.specs || {}
        })) || [],
        isCashback: item.cashback || false,
        isWholesale: item.wholesale || false,
        installment: item.installment ? {
          monthlyInstallment: this.extractPrice(item.installment.monthlyInstallment),
          term: item.installment.term,
          bank: item.installment.bank
        } : undefined,
        createdAt: item.createdAt,
        updatedAt: item.updatedAt
      }));

      return {
        products,
        totalResults: response.data.totalResults || 0,
        currentPage: page,
        totalPages: Math.ceil((response.data.totalResults || 0) / 40),
        query,
        filters: this.extractFilters(response.data.filters)
      };
    } catch (error) {
      console.error('Error searching Lazada products:', error);
      throw new Error(`Failed to search products: ${error.message}`);
    }
  }

  async getProductDetail(url: string): Promise<MarketplaceProduct> {
    try {
      // Extract product ID from URL
      const productId = this.extractProductId(url);
      const apiUrl = `${this.API_BASE}/product/detail`;
      
      const response = await this.fetchJson(apiUrl, {
        params: { id: productId }
      });
      
      const data = response.data;
      
      // Get product reviews
      const reviews = await this.getProductReviews(productId, { limit: 10 });

      return {
        id: data.id,
        marketplace: 'lazada',
        originalId: data.id,
        name: data.name,
        price: this.extractPrice(data.price),
        originalPrice: this.extractPrice(data.originalPrice || data.price),
        discount: data.discount || 0,
        rating: data.ratingScore || 0,
        reviewCount: data.reviewCount || 0,
        sold: data.sold || 0,
        stock: data.stock || 0,
        url: data.url ? this.normalizeUrl(data.url) : url,
        imageUrl: data.images?.[0] || data.image || '',
        seller: {
          id: data.sellerId || '',
          name: data.shopName || data.sellerName || '',
          url: this.normalizeUrl(data.shopUrl || data.sellerUrl || ''),
          city: data.location || '',
          isPowerBadge: data.sellerBadge === 'MALL' || data.sellerBadge === 'FLAGSHIP',
          level: data.sellerBadge || '',
        },
        isOfficialStore: data.sellerBadge === 'MALL' || data.sellerBadge === 'FLAGSHIP',
        isPreorder: data.isPreOrder || false,
        condition: data.condition?.toLowerCase() || 'new',
        stats: {
          viewCount: data.viewCount,
          soldCount: data.sold,
          interestCount: data.interestCount,
        },
        specifications: data.specifications || {},
        description: data.description || '',
        rating: {
          average: data.ratingScore || 0,
          totalRater: data.ratingCount || 0,
          stars: data.ratingBreakdown || { 1: 0, 2: 0, 3: 0, 4: 0, 5: 0 }
        },
        reviews: reviews,
        breadcrumbs: data.categories || [],
        shipping: {
          freeShipping: data.freeShipping || false,
          sameDayDelivery: data.sameDayDelivery || false,
          instantDelivery: data.instantDelivery || false,
          cashOnDelivery: data.cod || false,
        },
        variants: data.skus?.map((v: any) => ({
          id: v.id,
          name: v.name,
          price: this.extractPrice(v.price),
          originalPrice: this.extractPrice(v.originalPrice || v.price),
          stock: v.stock || 0,
          imageUrl: v.image || '',
          variantDetails: v.specs || {}
        })) || [],
        warranty: data.warranty,
        isCashback: data.cashback || false,
        isWholesale: data.wholesale || false,
        installment: data.installment ? {
          monthlyInstallment: this.extractPrice(data.installment.monthlyInstallment),
          term: data.installment.term,
          bank: data.installment.bank
        } : undefined,
        createdAt: data.createdAt,
        updatedAt: data.updatedAt
      };
    } catch (error) {
      console.error('Error getting Lazada product detail:', error);
      throw new Error(`Failed to get product detail: ${error.message}`);
    }
  }

  async getProductReviews(productId: string, options: any = {}): Promise<any[]> {
    const limit = options.limit || 10;
    const page = options.page || 1;
    const sort = options.sort || 'newest';
    
    try {
      const apiUrl = `${this.API_BASE}/product/reviews`;
      const params = {
        productId,
        page,
        pageSize: limit,
        sort,
        ...(options.rating && { rating: options.rating })
      };

      const response = await this.fetchJson(apiUrl, { params });
      
      return response.data.reviews.map((review: any) => ({
        id: review.id,
        userName: review.userName,
        userAvatar: review.userAvatar,
        rating: review.rating,
        comment: review.comment,
        createdAt: review.reviewTime,
        updatedAt: review.updatedTime,
        images: review.images || [],
        likes: review.likes,
        isBuyer: review.isBuyer,
        isVerifiedBuyer: review.isVerifiedBuyer,
        productVariant: review.productVariant,
        sellerReply: review.sellerReply ? {
          comment: review.sellerReply.comment,
          createdAt: review.sellerReply.date,
          updatedAt: review.sellerReply.updatedDate
        } : null
      }));
    } catch (error) {
      console.error('Error getting Lazada product reviews:', error);
      return [];
    }
  }

  private extractProductId(url: string): string {
    // Extract product ID from various URL formats
    const patterns = [
      /-i(\d+)-s-\d+/,  // -i12345678-s-12345678
      /(\d+)\.html/,    // 12345678.html
      /\/product\/([a-zA-Z0-9-]+)/  // /product/url-name
    ];

    for (const pattern of patterns) {
      const match = url.match(pattern);
      if (match && match[1]) {
        return match[1];
      }
    }

    // If no pattern matches, try to get the last part before .html
    const parts = url.split('/').filter(Boolean);
    const lastPart = parts[parts.length - 1];
    const idMatch = lastPart.match(/(\d+)/);
    
    return idMatch ? idMatch[1] : '';
  }

  private extractFilters(filters: any[]): any {
    const result: any = {};
    
    if (!filters || !filters.length) return result;

    filters.forEach(filter => {
      switch (filter.id) {
        case 'price':
          result.price = {
            min: filter.min,
            max: filter.max
          };
          break;
          
        case 'category':
          result.categories = filter.options.map((opt: any) => ({
            id: opt.id,
            name: opt.name,
            count: opt.count
          }));
          break;
          
        case 'seller':
          result.sellers = filter.options.map((opt: any) => ({
            id: opt.id,
            name: opt.name,
            count: opt.count,
            official: opt.official
          }));
          break;
          
        case 'rating':
          result.ratings = filter.options.map((opt: any) => ({
            rating: opt.rating,
            count: opt.count
          }));
          break;
          
        case 'location':
          result.locations = filter.options.map((opt: any) => ({
            id: opt.id,
            name: opt.name,
            count: opt.count
          }));
          break;
          
        case 'shipping':
          result.shippingOptions = filter.options.map((opt: any) => ({
            id: opt.id,
            name: opt.name,
            count: opt.count
          }));
          break;
      }
    });
    
    return result;
  }
}
