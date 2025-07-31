# Web Scraping App - Backend

This is the backend for the Web Scraping Application, built with Node.js, Express, TypeScript, and Prisma.

## Features

- User authentication (JWT)
- Role-based access control
- RESTful API endpoints
- PostgreSQL database with Prisma ORM
- Environment-based configuration
- Input validation
- Error handling
- Logging
- Rate limiting
- CORS support
- Marketplace Scraping (Tokopedia, Shopee, TikTok, etc.)
- Proxy management
- Concurrent request handling
- Retry mechanism for failed requests

## Prerequisites

- Node.js (v14 or later)
- npm or yarn
- PostgreSQL (v12 or later)
- Git
- Redis (for caching and rate limiting, optional)
- Proxies (recommended for production use)

## Setup

1. Clone the repository
2. Install dependencies:
   ```bash
   npm install
   ```
3. Copy `.env.example` to `.env` and update the values:
   ```bash
   cp .env.example .env
   ```
4. Start the development server:
   ```bash
   npm run dev
   ```

## Project Structure

```
backend/
├── src/
│   ├── config/      # Configuration files
│   ├── controllers/ # Request handlers
│   ├── middleware/  # Express middleware
│   ├── models/      # Database models
│   ├── routes/      # API routes
│   ├── services/    # Business logic
│   ├── utils/       # Utility functions
│   └── index.ts     # Application entry point
├── tests/           # Test files
├── .env.example     # Environment variables example
└── tsconfig.json    # TypeScript configuration
```

## Available Scripts

- `npm run dev` - Start development server with hot-reload
- `npm run build` - Compile TypeScript to JavaScript
- `npm start` - Start production server
- `npm test` - Run tests
- `npm run lint` - Run ESLint

## API Documentation

API documentation is available at `/api-docs` when running in development mode.

### Scraper API

#### Search Products

```http
POST /api/scraper/search
```

**Request Body**

```json
{
  "keyword": "smartphone",
  "marketplaces": ["tokopedia", "shopee"],
  "limit": 20,
  "minPrice": 1000000,
  "maxPrice": 10000000,
  "location": "jakarta",
  "sortBy": "price_asc"
}
```

**Response**

```json
{
  "success": true,
  "data": {
    "results": [
      {
        "marketplace": "tokopedia",
        "products": [
          {
            "name": "Smartphone XYZ",
            "price": 2500000,
            "originalPrice": 3000000,
            "discount": 500000,
            "rating": 4.5,
            "reviewCount": 120,
            "sellerName": "Toko ABC",
            "sellerLocation": "Jakarta Barat",
            "imageUrl": "https://...",
            "productUrl": "https://tokopedia.com/...",
            "marketplace": "tokopedia",
            "keyword": "smartphone",
            "timestamp": "2025-03-30T12:00:00Z"
          }
        ],
        "count": 1
      }
    ],
    "totalCount": 1,
    "allProducts": [
      {
        "name": "Smartphone XYZ",
        "price": 2500000,
        "originalPrice": 3000000,
        "discount": 500000,
        "rating": 4.5,
        "reviewCount": 120,
        "sellerName": "Toko ABC",
        "sellerLocation": "Jakarta Barat",
        "imageUrl": "https://...",
        "productUrl": "https://tokopedia.com/...",
        "marketplace": "tokopedia",
        "keyword": "smartphone",
        "timestamp": "2025-03-30T12:00:00Z"
      }
    ]
  }
}
```

#### Get Product Details

```http
POST /api/scraper/product-details
```

**Request Body**

```json
{
  "url": "https://www.tokopedia.com/example-product"
}
```

**Response**

```json
{
  "success": true,
  "data": {
    "name": "Smartphone XYZ",
    "price": 2500000,
    "originalPrice": 3000000,
    "discount": 500000,
    "rating": 4.5,
    "reviewCount": 120,
    "sellerName": "Toko ABC",
    "sellerLocation": "Jakarta Barat",
    "imageUrl": "https://...",
    "productUrl": "https://tokopedia.com/...",
    "marketplace": "tokopedia",
    "keyword": "",
    "timestamp": "2025-03-30T12:00:00Z"
  }
}
```

#### Get Supported Marketplaces

```http
GET /api/scraper/marketplaces
```

**Response**

```json
{
  "success": true,
  "data": ["tokopedia", "shopee", "tiktok"]
}
```

### Authentication

All endpoints require authentication. Include the JWT token in the Authorization header:

```
Authorization: Bearer <your-jwt-token>
```

### Error Responses

#### 401 Unauthorized

```json
{
  "success": false,
  "error": "Authentication required"
}
```

#### 403 Forbidden

```json
{
  "success": false,
  "error": "Insufficient permissions"
}
```

#### 404 Not Found

```json
{
  "success": false,
  "error": "Product not found"
}
```

#### 500 Internal Server Error

```json
{
  "success": false,
  "error": "Internal server error"
}
```

## Environment Variables

See `.env.example` for the list of required environment variables.

## Deployment

1. Build the application:
   ```bash
   npm run build
   ```
2. Start the production server:
   ```bash
   npm start
   ```

## License

Proprietary - All rights reserved.
