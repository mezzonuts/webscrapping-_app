# Web Scraping App - API Documentation

## Base URL
```
http://localhost:3001/api
```

## Authentication

### Register a new user
```
POST /auth/register
```

**Request Body:**
```json
{
  "email": "user@example.com",
  "password": "password123",
  "name": "John Doe"
}
```

**Response:**
```json
{
  "user": {
    "id": "123e4567-e89b-12d3-a456-426614174000",
    "email": "user@example.com",
    "name": "John Doe",
    "role": "USER"
  },
  "accessToken": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9..."
}
```

### Login
```
POST /auth/login
```

**Request Body:**
```json
{
  "email": "user@example.com",
  "password": "password123"
}
```

**Response:**
```json
{
  "user": {
    "id": "123e4567-e89b-12d3-a456-426614174000",
    "email": "user@example.com",
    "name": "John Doe",
    "role": "USER"
  },
  "accessToken": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9..."
}
```

### Refresh Token
```
POST /auth/refresh-token
```

**Response:**
```json
{
  "accessToken": "new-access-token-here"
}
```

### Logout
```
POST /auth/logout
```

**Headers:**
```
Authorization: Bearer <access-token>
```

**Response:**
```json
{
  "message": "Logged out successfully"
}
```

### Get Current User
```
GET /auth/me
```

**Headers:**
```
Authorization: Bearer <access-token>
```

**Response:**
```json
{
  "user": {
    "id": "123e4567-e89b-12d3-a456-426614174000",
    "email": "user@example.com",
    "name": "John Doe",
    "role": "USER",
    "isActive": true,
    "lastLoginAt": "2023-01-01T12:00:00.000Z",
    "createdAt": "2023-01-01T00:00:00.000Z"
  }
}
```

## Keywords

### Get All Keywords
```
GET /keywords
```

**Headers:**
```
Authorization: Bearer <access-token>
```

**Query Parameters:**
- `page` - Page number (default: 1)
- `limit` - Items per page (default: 10)
- `search` - Search term
- `category` - Filter by category
- `isActive` - Filter by active status (true/false)

**Response:**
```json
{
  "data": [
    {
      "id": "123e4567-e89b-12d3-a456-426614174000",
      "value": "smartphone",
      "category": "Electronics",
      "isActive": true,
      "createdAt": "2023-01-01T00:00:00.000Z",
      "updatedAt": "2023-01-01T00:00:00.000Z"
    }
  ],
  "meta": {
    "total": 1,
    "page": 1,
    "limit": 10,
    "totalPages": 1
  }
}
```

### Create Keyword
```
POST /keywords
```

**Headers:**
```
Authorization: Bearer <access-token>
Content-Type: application/json
```

**Request Body:**
```json
{
  "value": "laptop",
  "category": "Electronics",
  "description": "Search for laptop products"
}
```

**Response:**
```json
{
  "id": "123e4567-e89b-12d3-a456-426614174001",
  "value": "laptop",
  "category": "Electronics",
  "description": "Search for laptop products",
  "isActive": true,
  "createdAt": "2023-01-01T00:00:00.000Z",
  "updatedAt": "2023-01-01T00:00:00.000Z"
}
```

## Scraping Tasks

### Start New Scraping Task
```
POST /scraping-tasks
```

**Headers:**
```
Authorization: Bearer <access-token>
Content-Type: application/json
```

**Request Body:**
```json
{
  "name": "Electronics Scraping",
  "description": "Scrape electronics products",
  "keywords": ["smartphone", "laptop"],
  "marketplaces": ["tokopedia", "shopee"]
}
```

**Response:**
```json
{
  "id": "123e4567-e89b-12d3-a456-426614174002",
  "name": "Electronics Scraping",
  "description": "Scrape electronics products",
  "status": "PENDING",
  "progress": 0,
  "createdAt": "2023-01-01T00:00:00.000Z",
  "updatedAt": "2023-01-01T00:00:00.000Z"
}
```

### Get Scraping Task Status
```
GET /scraping-tasks/:id
```

**Headers:**
```
Authorization: Bearer <access-token>
```

**Response:**
```json
{
  "id": "123e4567-e89b-12d3-a456-426614174002",
  "name": "Electronics Scraping",
  "description": "Scrape electronics products",
  "status": "COMPLETED",
  "progress": 100,
  "startedAt": "2023-01-01T00:00:00.000Z",
  "completedAt": "2023-01-01T00:30:00.000Z",
  "error": null,
  "createdAt": "2023-01-01T00:00:00.000Z",
  "updatedAt": "2023-01-01T00:30:00.000Z"
}
```

## Scraped Data

### Get Scraped Data
```
GET /scraped-data
```

**Headers:**
```
Authorization: Bearer <access-token>
```

**Query Parameters:**
- `page` - Page number (default: 1)
- `limit` - Items per page (default: 10)
- `search` - Search term
- `marketplace` - Filter by marketplace
- `category` - Filter by category
- `minPrice` - Minimum price
- `maxPrice` - Maximum price
- `sortBy` - Field to sort by (e.g., "price", "-price" for descending)

**Response:**
```json
{
  "data": [
    {
      "id": "123e4567-e89b-12d3-a456-426614174003",
      "title": "Smartphone XYZ",
      "description": "Latest smartphone model",
      "price": 499.99,
      "originalPrice": 599.99,
      "currency": "IDR",
      "url": "https://example.com/product/123",
      "imageUrls": ["https://example.com/images/123.jpg"],
      "marketplace": "tokopedia",
      "category": "Electronics",
      "sellerName": "Tech Store",
      "sellerLocation": "Jakarta",
      "rating": 4.5,
      "reviewCount": 128,
      "stock": 50,
      "isOnSale": true,
      "discount": 16.67,
      "scrapedAt": "2023-01-01T12:00:00.000Z"
    }
  ],
  "meta": {
    "total": 1,
    "page": 1,
    "limit": 10,
    "totalPages": 1
  }
}
```

## Error Responses

### 400 Bad Request
```json
{
  "error": "Validation Error",
  "message": "Email is required"
}
```

### 401 Unauthorized
```json
{
  "error": "Unauthorized",
  "message": "Authentication required"
}
```

### 403 Forbidden
```json
{
  "error": "Forbidden",
  "message": "Insufficient permissions"
}
```

### 404 Not Found
```json
{
  "error": "Not Found",
  "message": "Resource not found"
}
```

### 500 Internal Server Error
```json
{
  "error": "Internal Server Error",
  "message": "An unexpected error occurred"
}
```
