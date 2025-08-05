import { MarketplaceScraper } from '../MarketplaceScraper';
import { MarketplaceProduct, MarketplaceSearchResult } from '../types/marketplace.types';

export class BlibliScraper extends MarketplaceScraper {
  private readonly API_BASE = 'https://www.blibli.com/backend';
  
  constructor() {
    super('blibli', 'https://www.blibli.com');
    this.headers = {
      ...this.headers,
      'authority': 'www.blibli.com',
      'x-api-version': '1.0',
      'x-client-name': 'blibli-desktop',
    };
  }

  async searchProducts(query: string, options: any = {}): Promise<MarketplaceSearchResult> {
    const page = options.page || 1;
    const sortBy = options.sortBy || '03'; // 03 = Relevance
    
    const searchUrl = `${this.API_BASE}/search/products`;
    const params = {
      searchTerm: query,
      start: (page - 1) * 40,
      itemPerPage: 40,
      sort: sortBy,
      intent: false,
      merchantSearch: false,
      multiCategory: false,
      postFilters: options.filters ? JSON.stringify(options.filters) : undefined,
      ...(options.categoryId && { categoryId: options.categoryId })
    };

    try {
      const response = await this.fetchJson(searchUrl, { params });
      
      const products: MarketplaceProduct[] = response.data.products.map((item: any) => ({
        id: item.id,
        marketplace: 'blibli',
        originalId: item.id,
        name: item.name,
        price: this.extractPrice(item.price.price),
        originalPrice: this.extractPrice(item.price.listPrice),
        discount: item.price.discount || 0,
        rating: item.review.rating || 0,
        reviewCount: item.review.count || 0,
        sold: item.soldRange?.id ? parseInt(item.soldRange.id.replace('+', '')) : 0,
        stock: item.stock,
        url: this.normalizeUrl(item.url),
        imageUrl: item.images[0]?.full || item.images[0]?.thumbnail || '',
        seller: {
          id: item.seller.id,
          name: item.seller.name,
          url: this.normalizeUrl(`/merchant/${item.seller.id}`),
          city: item.seller.location,
          isPowerBadge: item.seller.badges?.some((b: any) => b.code === 'POWER_MERCHANT'),
          level: item.seller.level?.name || '',
        },
        isOfficialStore: item.seller.official,
        isPreorder: item.preorder?.active || false,
        condition: 'new', // Blibli only sells new items
        stats: {
          viewCount: item.viewCount,
          soldCount: item.soldRange?.id ? parseInt(item.soldRange.id.replace('+', '')) : 0,
        },
        specifications: item.specifications?.reduce((acc: Record<string, string>, spec: any) => ({
          ...acc,
          [spec.name]: spec.value
        }), {}) || {},
        description: item.description || '',
        rating: {
          average: item.review.rating || 0,
          totalRater: item.review.count || 0,
          stars: item.review.ratingBreakdown?.reduce((acc: any, curr: any) => ({
            ...acc,
            [curr.rating]: curr.count
          }), {}) || { 1: 0, 2: 0, 3: 0, 4: 0, 5: 0 }
        },
        reviews: [],
        breadcrumbs: item.breadcrumb?.map((b: any) => b.name) || [],
        shipping: {
          freeShipping: item.shipping?.freeShipping || false,
          sameDayDelivery: item.shipping?.sameDay || false,
          instantDelivery: item.shipping?.instantDelivery || false,
          cashOnDelivery: item.shipping?.cod || false,
        },
        variants: item.variants?.map((v: any) => ({
          id: v.id,
          name: v.name,
          price: this.extractPrice(v.price),
          originalPrice: this.extractPrice(v.listPrice),
          stock: v.stock,
          imageUrl: v.image || '',
          variantDetails: v.variantDetails || {}
        })) || [],
        createdAt: item.createdAt,
        updatedAt: item.updatedAt
      }));

      return {
        products,
        totalResults: response.data.paging.totalRecords,
        currentPage: page,
        totalPages: Math.ceil(response.data.paging.totalRecords / 40),
        query,
        filters: this.extractFilters(response.data.filters)
      };
    } catch (error) {
      console.error('Error searching Blibli products:', error);
      throw new Error(`Failed to search products: ${error.message}`);
    }
  }

  async getProductDetail(url: string): Promise<MarketplaceProduct> {
    try {
      // Extract product ID from URL
      const productId = this.extractProductId(url);
      const apiUrl = `${this.API_BASE}/product-detail`;
      
      const response = await this.fetchJson(apiUrl, {
        params: { id: productId }
      });
      
      const data = response.data;
      
      // Get product reviews
      const reviews = await this.getProductReviews(productId, { limit: 10 });

      return {
        id: data.id,
        marketplace: 'blibli',
        originalId: data.id,
        name: data.name,
        price: this.extractPrice(data.price.price),
        originalPrice: this.extractPrice(data.price.listPrice),
        discount: data.price.discount || 0,
        rating: data.review.rating || 0,
        reviewCount: data.review.count || 0,
        sold: data.soldRange?.id ? parseInt(data.soldRange.id.replace('+', '')) : 0,
        stock: data.stock.available,
        url: data.url ? this.normalizeUrl(data.url) : url,
        imageUrl: data.images[0]?.full || data.images[0]?.thumbnail || '',
        seller: {
          id: data.seller.id,
          name: data.seller.name,
          url: this.normalizeUrl(`/merchant/${data.seller.id}`),
          city: data.seller.location,
          isPowerBadge: data.seller.badges?.some((b: any) => b.code === 'POWER_MERCHANT'),
          level: data.seller.level?.name || '',
        },
        isOfficialStore: data.seller.official,
        isPreorder: data.preorder?.active || false,
        condition: 'new',
        stats: {
          viewCount: data.viewCount,
          soldCount: data.soldRange?.id ? parseInt(data.soldRange.id.replace('+', '')) : 0,
        },
        specifications: data.specifications?.reduce((acc: Record<string, string>, spec: any) => ({
          ...acc,
          [spec.name]: spec.value
        }), {}) || {},
        description: data.description || '',
        rating: {
          average: data.review.rating || 0,
          totalRater: data.review.count || 0,
          stars: data.review.ratingBreakdown?.reduce((acc: any, curr: any) => ({
            ...acc,
            [curr.rating]: curr.count
          }), {}) || { 1: 0, 2: 0, 3: 0, 4: 0, 5: 0 }
        },
        reviews: reviews,
        breadcrumbs: data.breadcrumb?.map((b: any) => b.name) || [],
        shipping: {
          freeShipping: data.shipping?.freeShipping || false,
          sameDayDelivery: data.shipping?.sameDay || false,
          instantDelivery: data.shipping?.instantDelivery || false,
          cashOnDelivery: data.shipping?.cod || false,
        },
        variants: data.variants?.map((v: any) => ({
          id: v.id,
          name: v.name,
          price: this.extractPrice(v.price),
          originalPrice: this.extractPrice(v.listPrice),
          stock: v.stock,
          imageUrl: v.image || '',
          variantDetails: v.variantDetails || {}
        })) || [],
        warranty: data.warranty,
        isCashback: data.promos?.some((p: any) => p.type === 'CASHBACK'),
        isWholesale: data.wholesale?.active || false,
        installment: data.installment ? {
          monthlyInstallment: this.extractPrice(data.installment.monthlyInstallment),
          term: data.installment.term,
          bank: data.installment.bank
        } : undefined,
        createdAt: data.createdAt,
        updatedAt: data.updatedAt
      };
    } catch (error) {
      console.error('Error getting Blibli product detail:', error);
      throw new Error(`Failed to get product detail: ${error.message}`);
    }
  }

  async getProductReviews(productId: string, options: any = {}): Promise<any[]> {
    const limit = options.limit || 10;
    const page = options.page || 1;
    const sort = options.sort || 'newest';
    
    try {
      const apiUrl = `${this.API_BASE}/product-reviews`;
      const params = {
        productId,
        page,
        itemPerPage: limit,
        sort,
        ...(options.rating && { rating: options.rating })
      };

      const response = await this.fetchJson(apiUrl, { params });
      
      return response.data.reviews.map((review: any) => ({
        id: review.id,
        userName: review.user.name,
        userAvatar: review.user.avatar,
        rating: review.rating,
        comment: review.comment,
        createdAt: review.date,
        updatedAt: review.updatedDate,
        images: review.images?.map((img: any) => ({
          url: img.full,
          thumbnailUrl: img.thumbnail
        })) || [],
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
      console.error('Error getting Blibli product reviews:', error);
      return [];
    }
  }

  private extractProductId(url: string): string {
    // Extract product ID from various URL formats
    const patterns = [
      /\/p\/([a-zA-Z0-9-]+)/,  // /p/product-id
      /\/product\/([a-zA-Z0-9-]+)/,  // /product/product-id
      /\/p\/[a-zA-Z0-9-]+\/([a-zA-Z0-9-]+)$/  // /p/category-name/product-id
    ];

    for (const pattern of patterns) {
      const match = url.match(pattern);
      if (match && match[1]) {
        return match[1];
      }
    }

    // If no pattern matches, try to get the last part of the URL
    const parts = url.split('/').filter(Boolean);
    return parts[parts.length - 1] || '';
  }

  private extractFilters(filters: any[]): any {
    const result: any = {};
    
    if (!filters || !filters.length) return result;

    filters.forEach(filter => {
      switch (filter.type) {
        case 'PRICE':
          result.price = {
            min: filter.min,
            max: filter.max
          };
          break;
          
        case 'CATEGORY':
          result.categories = filter.items.map((item: any) => item.name);
          break;
          
        case 'LOCATION':
          result.locations = filter.items.map((item: any) => item.name);
          break;
          
        case 'MERCHANT':
          result.merchants = filter.items.map((item: any) => ({
            id: item.id,
            name: item.name,
            official: item.official
          }));
          break;
          
        case 'RATING':
          result.ratings = filter.items.map((item: any) => ({
            rating: item.rating,
            count: item.count
          }));
          break;
      }
    });
    
    return result;
  }
}
