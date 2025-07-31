export interface Product {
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

export interface ScraperConfig {
  name: string;
  baseUrl: string;
  searchEndpoint: string;
  productEndpoint: string;
  headers: Record<string, string>;
}

export interface ScraperOptions {
  proxyService?: any; // You might want to type this properly
  delayBetweenRequests?: number;
  maxRetries?: number;
}

export interface SearchOptions {
  limit?: number;
  page?: number;
  sortBy?: 'relevancy' | 'price_asc' | 'price_desc' | 'rating' | 'newest' | 'sales';
  minPrice?: number;
  maxPrice?: number;
  location?: string;
}
