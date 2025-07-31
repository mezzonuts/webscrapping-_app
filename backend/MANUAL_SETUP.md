# Manual Database Setup Guide

## Prerequisites
- PostgreSQL installed and running
- Node.js and npm installed
- Prisma CLI installed (`npm install -g prisma`)

## Setup Steps

1. **Create a PostgreSQL database**
   ```bash
   createdb web_scraping
   ```

2. **Create a .env file**
   ```bash
   cp .env.example .env
   ```

3. **Update the .env file** with your database credentials:
   ```env
   # Database Configuration
   DATABASE_URL="postgresql://username:password@localhost:5432/web_scraping?schema=public"
   ```
   Replace `username` and `password` with your PostgreSQL credentials.

4. **Install dependencies**
   ```bash
   npm install
   ```

5. **Run database migrations**
   ```bash
   npx prisma migrate dev --name init
   ```

6. **Generate Prisma Client**
   ```bash
   npx prisma generate
   ```

7. **Start the development server**
   ```bash
   npm run dev
   ```

## Creating the First Admin User

After setting up the database, you'll need to create an admin user. You can do this by:

1. Using Prisma Studio (recommended for development):
   ```bash
   npx prisma studio
   ```
   Then navigate to http://localhost:5555 and manually create a user.

2. Or by running a script (create-admin.js):
   ```javascript
   const { PrismaClient } = require('@prisma/client');
   const bcrypt = require('bcrypt');
   const prisma = new PrismaClient();

   async function createAdmin() {
     const hashedPassword = await bcrypt.hash('admin123', 10);
     
     await prisma.user.create({
       data: {
         email: 'admin@example.com',
         password: hashedPassword,
         name: 'Admin User',
         role: 'ADMIN',
       },
     });
     
     console.log('Admin user created successfully!');
   }

   createAdmin()
     .catch(console.error)
     .finally(() => prisma.$disconnect());
   ```

   Run it with:
   ```bash
   node -e "require('./create-admin.js')"
   ```

## Troubleshooting

- If you get a connection error, make sure PostgreSQL is running and the credentials in `.env` are correct.
- If you need to reset the database:
  ```bash
  npx prisma migrate reset --force
  ```
- For other issues, check the Prisma documentation: https://www.prisma.io/docs/
