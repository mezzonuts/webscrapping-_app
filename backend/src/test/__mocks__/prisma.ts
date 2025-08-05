import { PrismaClient } from '@prisma/client';

// Create a mock Prisma client
const mockPrisma = new PrismaClient();

// Mock the Prisma client methods used in the tests
mockPrisma.user.findUnique = jest.fn().mockImplementation(({ where }) => {
  if (where.email === 'admin@example.com') {
    return Promise.resolve({
      id: 'admin-id',
      email: 'admin@example.com',
      name: 'Admin User',
      role: 'ADMIN',
      isActive: true,
      lastLoginAt: new Date(),
      password: 'hashed-password',
      createdAt: new Date(),
      updatedAt: new Date()
    });
  }
  
  if (where.email === 'test@example.com') {
    return Promise.resolve({
      id: 'user-id',
      email: 'test@example.com',
      name: 'Test User',
      role: 'USER',
      isActive: true,
      lastLoginAt: new Date(),
      password: 'hashed-password',
      createdAt: new Date(),
      updatedAt: new Date()
    });
  }
  
  return Promise.resolve(null);
});

mockPrisma.user.findMany = jest.fn().mockResolvedValue([
  {
    id: 'user-id',
    email: 'test@example.com',
    name: 'Test User',
    role: 'USER',
    isActive: true,
    lastLoginAt: new Date(),
    createdAt: new Date(),
    updatedAt: new Date()
  }
]);

mockPrisma.user.update = jest.fn().mockImplementation(({ where, data }) => {
  return Promise.resolve({
    id: where.id,
    email: where.email || 'test@example.com',
    name: 'Test User',
    role: 'USER',
    isActive: data.isActive !== undefined ? data.isActive : true,
    lastLoginAt: new Date(),
    createdAt: new Date(),
    updatedAt: new Date()
  });
});

export default mockPrisma;
