// Basic Seller type
export interface Seller {
  id: string;
  name: string;
  url: string;
  isOfficial: boolean;
  rating?: number;
  location?: string;
  avatarUrl?: string;
  stats?: {
    productCount?: number;
    followerCount?: number;
    rating?: number;
    reviewCount?: number;
  };
}

// Basic Review type
export interface Review {
  id: string;
  user: {
    id: string;
    name: string;
    avatarUrl?: string;
  };
  rating: number;
  comment: string;
  images?: string[];
  createdAt: string;
}

// Basic Product type
export interface Product {
  id: string;
  name: string;
  price: number;
  originalPrice?: number;
  stock: number;
  imageUrl: string;
  marketplace: string;
  url: string;
  category?: string;
  description?: string;
  rating?: number;
  reviewCount?: number;
  seller?: Seller;
  createdAt?: string;
  updatedAt?: string;
}

export interface MarketplaceProduct {
  id: string;
  name: string;
  marketplace: 'bukalapak' | 'blibli' | 'lazada';
  originalId: string;
  url: string;
  category?: string;
  breadcrumbs: string[];
  price: number;
  originalPrice?: number;
  stock: number;
  imageUrl: string;
  warranty?: string;
  condition: 'new' | 'used' | 'refurbished';
  isOfficialStore: boolean;
  isPreorder: boolean;
  isCashback: boolean;
  isWholesale: boolean;
  installment?: {
    monthlyInstallment: number;
    term: number;
    bank?: string;
  };
  shipping?: {
    freeShipping: boolean;
    sameDayDelivery?: boolean;
    instantDelivery?: boolean;
    cashOnDelivery: boolean;
  };
  stats?: {
    viewCount?: number;
    soldCount?: number;
    ratingAverage?: number;
    reviewCount?: number;
    interestCount?: number;
  };
  variants?: ProductVariant[];
  specifications: Record<string, string>;
  description: string;
  rating: {
    average: number;
    totalRater: number;
    stars: Record<1 | 2 | 3 | 4 | 5, number>;
  };
  reviews: Review[];
  seller: Seller;
  createdAt: string;
  updatedAt: string;
}


export interface ProductVariant {
  id: string;
  name: string;
  price: number;
  originalPrice?: number;
  stock: number;
  imageUrl: string;
  variantDetails: Record<string, string>;
}

export interface MarketplaceSearchResult {
  products: MarketplaceProduct[];
  totalResults: number;
  currentPage: number;
  totalPages: number;
  query: string;
  filters: {
    price?: {
      min: number;
      max: number;
    };
    categories?: string[];
    locations?: string[];
    conditions?: string[];
    ratings?: number[];
  };
}
