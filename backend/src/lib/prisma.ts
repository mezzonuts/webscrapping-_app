// Import from the generated Prisma client
import { PrismaClient } from '../generated/prisma';

// Add Prisma to the global type
declare global {
  // eslint-disable-next-line no-var
  var prisma: PrismaClient | undefined;
}

// In development, use a global instance to prevent too many connections
const prisma = global.prisma || new PrismaClient({
  log: process.env.NODE_ENV === 'development' ? ['query', 'error', 'warn'] : ['error'],
  datasources: {
    db: {
      url: process.env.DATABASE_URL,
    },
  },
});

// Only store in global in development to prevent memory leaks
if (process.env.NODE_ENV === 'development') {
  global.prisma = prisma;
}

export default prisma;