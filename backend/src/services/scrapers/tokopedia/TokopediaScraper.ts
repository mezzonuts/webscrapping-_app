import { BaseScraper, ScrapedProduct } from '../BaseScraper';

export class TokopediaScraper extends BaseScraper {
  private readonly BASE_URL = 'https://www.tokopedia.com';
  private readonly SEARCH_URL = `${this.BASE_URL}/search`;
  private readonly PRODUCT_URL = `${this.BASE_URL}/p`;

  constructor(options = {}) {
    super('tokopedia', {
      headers: {
        'User-Agent':
          'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/91.0.4472.124 Safari/537.36',
        'Accept': 'text/html,application/xhtml+xml,application/xml;q=0.9,image/webp,*/*;q=0.8',
        'Accept-Language': 'en-US,en;q=0.5',
        'Referer': 'https://www.tokopedia.com/',
      },
      ...options,
    });
  }

  async searchProducts(keyword: string, limit: number = 20): Promise<ScrapedProduct[]> {
    try {
      const url = new URL(this.SEARCH_URL);
      url.searchParams.append('q', keyword);
      url.searchParams.append('ob', '5'); // Sort by relevancy
      
      const html = await this.makeRequest(url.toString(), {
        method: 'GET',
      });

      // Parse HTML to extract product data
      // Note: This is a simplified example. In production, you might want to use a proper HTML parser
      const products: ScrapedProduct[] = [];
      
      // This is a simplified example - you'll need to adjust the selectors based on Tokopedia's actual HTML structure
      const productRegex = /<div[^>]*data-testid="divProductWrapper[^>]*>([\s\S]*?)<\/div>/g;
      let match;
      
      while ((match = productRegex.exec(html)) !== null && products.length < limit) {
        const productHtml = match[1];
        
        // Extract product details using regex (simplified)
        const nameMatch = productHtml.match(/data-testid="spnSRPProdName"[^>]*>([^<]+)</);
        const priceMatch = productHtml.match(/data-testid="spnSRPProdPrice"[^>]*>([^<]+)</);
        const urlMatch = productHtml.match(/href="([^"]+)"/);
        const imageMatch = productHtml.match(/data-testid="imgSRPProdMain"[^>]*src="([^"]+)"/);
        const ratingMatch = productHtml.match(/data-testid="spnSRPProdRating"[^>]*>([^<]+)</);
        const soldMatch = productHtml.match(/data-testid="spnSRPProdSold"[^>]*>([^<]+)</);
        const shopNameMatch = productHtml.match(/data-testid="spnSRPProdTabShopLoc"[^>]*>([^<]+)</);
        const locationMatch = productHtml.match(/data-testid="spnSRPProdTabShopLoc"[^>]*>([^<]+)</);
        
        if (nameMatch && priceMatch && urlMatch) {
          const price = this.parsePrice(priceMatch[1]);
          
          if (price) {
            const product: ScrapedProduct = {
              id: urlMatch[1].split('/').pop() || '', // Extract ID from URL
              name: nameMatch[1].trim(),
              price,
              originalPrice: price, // Assume original price is same as price if not available
              discount: 0, // Default discount to 0 if not available
              rating: ratingMatch ? parseFloat(ratingMatch[1]) : 0,
              reviewCount: soldMatch ? this.parseSoldCount(soldMatch[1]) : 0,
              sellerName: shopNameMatch ? shopNameMatch[1].trim() : 'Unknown Seller',
              sellerLocation: locationMatch ? locationMatch[1].trim() : 'Indonesia',
              imageUrl: imageMatch ? imageMatch[1] : '',
              productUrl: new URL(urlMatch[1], this.BASE_URL).toString(),
              marketplace: 'tokopedia',
              keyword,
              timestamp: new Date().toISOString(),
              categories: [],
              images: imageMatch ? [imageMatch[1]] : [],
              specifications: {},
            };
            
            products.push(product);
          }
        }
      }
      
      return products;
    } catch (error) {
      console.error('Error searching Tokopedia products:', error);
      throw error;
    }
  }

  async getProductDetails(url: string): Promise<ScrapedProduct | null> {
    try {
      const html = await this.makeRequest(url, {
        method: 'GET',
      });

      // Parse HTML to extract detailed product data
      // This is a simplified example - you'll need to adjust the selectors
      
      const nameMatch = html.match(/<h1[^>]*data-testid="lblPDPDetailProductName"[^>]*>([\s\S]*?)<\/h1>/);
      const priceMatch = html.match(/<div[^>]*data-testid="lblPDPDetailProductPrice"[^>]*>([\s\S]*?)<\/div>/);
      const ratingMatch = html.match(/<div[^>]*data-testid="lblPDPDetailProductRatingNumber"[^>]*>([\s\S]*?)<\/div>/);
      const reviewCountMatch = html.match(/<div[^>]*data-testid="lblPDPDetailProductRatingCounter"[^>]*>([\s\S]*?)<\/div>/);
      const sellerNameMatch = html.match(/<a[^>]*data-testid="llbPDPFooterShopName"[^>]*>([\s\S]*?)<\/a>/);
      const locationMatch = html.match(/<div[^>]*data-testid="llbPDPFooterShopCity"[^>]*>([\s\S]*?)<\/div>/);
      const imageMatch = html.match(/<img[^>]*data-testid="PDPMainImage"[^>]*src="([^"]+)"/);
      
      if (nameMatch && priceMatch) {
        const price = this.parsePrice(priceMatch[1]);
        
        if (price) {
          return {
            name: nameMatch[1].trim(),
            price,
            productUrl: url,
            marketplace: 'tokopedia',
            keyword: '',
            timestamp: new Date(),
            ...(imageMatch && { imageUrl: imageMatch[1] }),
            ...(ratingMatch && { rating: parseFloat(ratingMatch[1]) }),
            ...(reviewCountMatch && { reviewCount: this.parseReviewCount(reviewCountMatch[1]) }),
            ...(sellerNameMatch && { sellerName: sellerNameMatch[1].trim() }),
            ...(locationMatch && { sellerLocation: locationMatch[1].trim() }),
          };
        }
      }
      
      return null;
    } catch (error) {
      console.error('Error getting Tokopedia product details:', error);
      throw error;
    }
  }

  private parsePrice(priceStr: string): number | null {
    try {
      // Remove currency symbols, thousands separators, and whitespace
      const cleanPrice = priceStr
        .replace(/[^0-9,.-]/g, '')
        .replace(/\./g, '')
        .replace(',', '.');
      
      const price = parseFloat(cleanPrice);
      return isNaN(price) ? null : price;
    } catch (error) {
      console.error('Error parsing price:', error);
      return null;
    }
  }

  private parseSoldCount(soldStr: string): number {
    try {
      // Example: 'Terjual 1.2rb+'
      const match = soldStr.match(/[0-9.,]+/);
      if (!match) return 0;
      
      let count = parseFloat(match[0].replace(/\./g, '').replace(',', '.'));
      
      // Handle 'rb' (thousands) and 'jt' (millions) suffixes
      if (soldStr.includes('rb')) {
        count *= 1000;
      } else if (soldStr.includes('jt')) {
        count *= 1000000;
      }
      
      return Math.round(count);
    } catch (error) {
      console.error('Error parsing sold count:', error);
      return 0;
    }
  }

  private parseReviewCount(reviewStr: string): number {
    try {
      // Example: '(1.2rb ulasan)'
      const match = reviewStr.match(/[0-9.,]+/);
      if (!match) return 0;
      
      let count = parseFloat(match[0].replace(/\./g, '').replace(',', '.'));
      
      // Handle 'rb' (thousands) and 'jt' (millions) suffixes
      if (reviewStr.includes('rb')) {
        count *= 1000;
      } else if (reviewStr.includes('jt')) {
        count *= 1000000;
      }
      
      return Math.round(count);
    } catch (error) {
      console.error('Error parsing review count:', error);
      return 0;
    }
  }
}
