#!/bin/bash

# Create .env file if it doesn't exist
if [ ! -f .env ]; then
    echo "Creating .env file from .env.example"
    cp .env.example .env
    
    # Generate random secrets if needed
    if grep -q "your_jwt_secret_here" .env; then
        echo "Generating JWT secret..."
        JWT_SECRET=$(openssl rand -base64 32 | tr -d '\n' | tr -d ' ')
        sed -i '' "s|your_jwt_secret_here|${JWT_SECRET}|g" .env
    fi
    
    if grep -q "your_refresh_token_secret_here" .env; then
        echo "Generating refresh token secret..."
        REFRESH_SECRET=$(openssl rand -base64 32 | tr -d '\n' | tr -d ' ')
        sed -i '' "s|your_refresh_token_secret_here|${REFRESH_SECRET}|g" .env
    fi
    
    if grep -q "your_session_secret_here" .env; then
        echo "Generating session secret..."
        SESSION_SECRET=$(openssl rand -base64 32 | tr -d '\n' | tr -d ' ')
        sed -i '' "s|your_session_secret_here|${SESSION_SECRET}|g" .env
    fi
    
    echo "Please update the DATABASE_URL in the .env file with your PostgreSQL credentials"
    exit 1
fi

# Load environment variables
export $(grep -v '^#' .env | xargs)

# Check if PostgreSQL is running
if ! pg_isready -q; then
    echo "PostgreSQL is not running. Please start PostgreSQL and try again."
    exit 1
fi

# Create database if it doesn't exist
psql -U postgres -tc "SELECT 1 FROM pg_database WHERE datname = 'web_scraping'" | grep -q 1 || \
    psql -U postgres -c "CREATE DATABASE web_scraping;"

# Run database migrations
npx prisma migrate dev --name init

echo "Database setup complete!"
