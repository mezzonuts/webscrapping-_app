import dotenv from 'dotenv';
import path from 'path';
import { execSync } from 'child_process';
import prisma, { UserRole } from '../models/user.model';

// Load environment variables from test-config.env file
dotenv.config({ path: path.join(process.cwd(), 'test-config.env') });

// Verify database URL is set
if (!process.env.DATABASE_URL) {
  throw new Error('DATABASE_URL is not defined in test environment');
}

console.log(`Using database: ${process.env.DATABASE_URL}`);

// Set test environment variables if not already set
process.env.NODE_ENV = 'test';
process.env.JWT_SECRET = process.env.JWT_SECRET || 'test-secret';
process.env.JWT_EXPIRES_IN = process.env.JWT_EXPIRES_IN || '1h';

// Use the singleton Prisma client instance from the user model

// Handle unhandled promise rejections
process.on('unhandledRejection', (reason, promise) => {
  console.error('Unhandled Rejection at:', promise, 'reason:', reason);
  process.exit(1);
});

// Run database migrations before tests
const runMigrations = async () => {
  try {
    console.log('Running database migrations...');
    execSync('npx prisma migrate deploy', { stdio: 'inherit' });
  } catch (error) {
    console.error('Failed to run migrations:', error);
    throw error;
  }
};

// Clear test data from the database
async function clearTestData() {
  try {
    // Disable foreign key checks temporarily
    await prisma.$executeRaw`SET session_replication_role = 'replica'`;
    
    // Delete all data from tables in the correct order to respect foreign key constraints
    await prisma.refreshToken.deleteMany({});
    await prisma.scrapedData.deleteMany({});
    await prisma.keyword.deleteMany({});
    await prisma.scrapingTask.deleteMany({});
    await prisma.user.deleteMany({});
    
    // Re-enable foreign key checks
    await prisma.$executeRaw`SET session_replication_role = 'origin'`;
  } catch (error) {
    console.error('Error clearing test data:', error);
    throw error;
  }
}

beforeAll(async () => {
  // Run migrations to ensure the database schema is up to date
  await runMigrations();
  
  // Connect to the test database
  await prisma.$connect();
  
  // Clear test data
  await clearTestData();
});

afterAll(async () => {
  // Clear test data after all tests
  await clearTestData();
  
  // Disconnect from the database
  await prisma.$disconnect();
});

// Export the Prisma client for use in tests
export { prisma };
