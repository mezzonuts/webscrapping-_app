// TikTok Shop specific types
export interface TikTokSearchResponse {
  data: {
    products?: Array<{
      id: string;
      title: string;
      price: {
        min_original_price: number;
        min_sale_price: number;
        max_sale_price: number;
        currency: string;
      };
      rating_star: number;
      review_count: number;
      shop: {
        shop_name: string;
        location: string;
      };
      images: string[];
    }>;
  };
}

export interface TikTokProductResponse {
  data: {
    product: {
      id: string;
      title: string;
      price: {
        min_original_price: number;
        min_sale_price: number;
        max_sale_price: number;
        currency: string;
      };
      description: string;
      rating_star: number;
      review_count: number;
      shop: {
        shop_name: string;
        location: string;
      };
      images: string[];
      attributes: Array<{
        name: string;
        value: string;
      }>;
      categories: Array<{
        name: string;
      }>;
    };
  };
}
