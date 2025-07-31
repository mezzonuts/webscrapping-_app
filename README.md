# Web Scraping Application

A comprehensive web application for scraping product data and collecting company leads from various Indonesian marketplaces with manual entry support and city-based targeting.

## Features

- **Multi-marketplace Scraping**: Support for TikTok Shop, Tokopedia, Shopee, and more
- **Lead Management**: Store and manage company and contact information
- **Location-based Filtering**: Target specific cities across Indonesia
- **Keyword Management**: Advanced keyword tracking and analysis
- **Analytics Dashboard**: Visualize scraping results and lead data

## Tech Stack

### Frontend
- React.js with TypeScript
- Material-UI/Tailwind CSS for styling
- Redux for state management
- Chart.js for data visualization

### Backend
- Node.js with Express.js / Python with FastAPI
- PostgreSQL / MongoDB for database
- Redis for caching and queue management
- Puppeteer/Playwright for web scraping

### Infrastructure
- Docker for containerization
- Nginx as reverse proxy
- AWS/GCP for hosting (optional)

## Getting Started

### Prerequisites
- Node.js (v16+)
- npm or yarn
- Python (if using FastAPI)
- Docker (optional)

### Installation

1. Clone the repository:
   ```bash
   git clone [repository-url]
   cd web-scraping-app
   ```

2. Install frontend dependencies:
   ```bash
   cd frontend
   npm install
   ```

3. Install backend dependencies:
   ```bash
   cd ../backend
   npm install  # or pip install -r requirements.txt for Python
   ```

4. Set up environment variables (copy .env.example to .env and configure)

5. Start the development servers:
   ```bash
   # In one terminal (backend)
   cd backend
   npm run dev
   
   # In another terminal (frontend)
   cd frontend
   npm start
   ```

## Project Structure

```
web-scraping-app/
├── frontend/               # Frontend React application
│   ├── src/
│   │   ├── components/     # Reusable UI components
│   │   ├── pages/          # Page components
│   │   ├── services/       # API services
│   │   └── utils/          # Utility functions
│   └── public/             # Static files
├── backend/                # Backend server
│   ├── src/
│   │   ├── routes/         # API routes
│   │   ├── controllers/    # Request handlers
│   │   ├── models/         # Database models
│   │   ├── services/       # Business logic
│   │   └── config/         # Configuration files
│   └── tests/              # Backend tests
├── docs/                   # Documentation
└── docker/                 # Docker configuration
```

## Development Workflow

1. Create a new branch for your feature/bugfix:
   ```bash
   git checkout -b feature/your-feature-name
   ```

2. Make your changes and commit them:
   ```bash
   git add .
   git commit -m "Add your commit message"
   ```

3. Push your changes and create a pull request

## License

This project is proprietary and confidential.
