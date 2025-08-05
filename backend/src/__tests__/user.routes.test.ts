import request from 'supertest';
import { Express } from 'express';
import { createServer } from '../utils/server';
import prisma from '../../test/__mocks__/prisma';
import { findUserByEmail, User } from '../models/user.model';
import { generateTokens } from '../utils/jwt';

declare global {
  namespace NodeJS {
    interface ProcessEnv {
      JWT_SECRET: string;
      JWT_EXPIRES_IN: string;
    }
  }
}

// Mock environment variables
process.env.JWT_SECRET = 'test-secret';
process.env.JWT_EXPIRES_IN = '1h';

const app: Express = createServer();

const testUser = {
  name: 'Test User',
  email: 'test@example.com',
  password: 'Password123!',
  role: 'USER' as const,
  isActive: true
};

describe('User Routes', () => {
  let authToken: string;
  let userId: string = '';
  let adminToken: string;

  beforeAll(async () => {
    // Mock user data
    const mockUser = {
      id: 'user-id',
      name: testUser.name,
      email: testUser.email,
      password: 'hashed-password',
      role: 'USER' as const,
      isActive: true,
      lastLoginAt: new Date(),
      createdAt: new Date(),
      updatedAt: new Date()
    };
    
    const mockAdmin = {
      id: 'admin-id',
      name: 'Admin User',
      email: 'admin@example.com',
      password: 'hashed-password',
      role: 'ADMIN' as const,
      isActive: true,
      lastLoginAt: new Date(),
      createdAt: new Date(),
      updatedAt: new Date()
    };
    
    // Set up Prisma mocks
    (prisma.user.findUnique as jest.Mock).mockImplementation(({ where }) => {
      if (where.email === 'admin@example.com') return Promise.resolve(mockAdmin);
      if (where.email === testUser.email) return Promise.resolve(mockUser);
      return Promise.resolve(null);
    });
    
    (prisma.user.findMany as jest.Mock).mockResolvedValue([mockUser]);
    
    (prisma.user.update as jest.Mock).mockImplementation(({ where, data }) => {
      return Promise.resolve({
        ...(where.email === 'admin@example.com' ? mockAdmin : mockUser),
        ...data
      });
    });
    
    // Set up test data
    userId = mockUser.id;
    
    // Generate tokens
    const userTokens = generateTokens(mockUser);
    const adminTokens = generateTokens(mockAdmin);
    
    authToken = userTokens.accessToken;
    adminToken = adminTokens.accessToken;
  });

  afterAll(async () => {
    // Clear all mocks
    jest.clearAllMocks();
  });

  describe('GET /api/users/profile', () => {
    it('should return 200 and user profile', async () => {
      const { statusCode, body } = await request(app)
        .get('/api/users/profile')
        .set('Authorization', `Bearer ${authToken}`);
      
      expect(statusCode).toBe(200);
      expect(body).toHaveProperty('email', testUser.email);
      expect(body).not.toHaveProperty('password');
    });

    it('should return 401 if not authenticated', async () => {
      const { statusCode } = await request(app)
        .get('/api/users/profile');
      
      expect(statusCode).toBe(401);
    });
  });

  describe('PUT /api/users/profile', () => {
    it('should update user profile', async () => {
      const updatedName = 'Updated Test User';
      const { statusCode, body } = await request(app)
        .put('/api/users/profile')
        .set('Authorization', `Bearer ${authToken}`)
        .send({ name: updatedName });
      
      expect(statusCode).toBe(200);
      expect(body).toHaveProperty('name', updatedName);
    });
  });

  describe('PUT /api/users/change-password', () => {
    it('should change user password', async () => {
      const { statusCode } = await request(app)
        .put('/api/users/change-password')
        .set('Authorization', `Bearer ${authToken}`)
        .send({
          currentPassword: testUser.password,
          newPassword: 'NewPassword123!'
        });
      
      expect(statusCode).toBe(200);
      
      // Update the test password for subsequent tests
      testUser.password = 'NewPassword123!';
    });

    it('should return 400 if current password is incorrect', async () => {
      const { statusCode } = await request(app)
        .put('/api/users/change-password')
        .set('Authorization', `Bearer ${authToken}`)
        .send({
          currentPassword: 'wrongpassword',
          newPassword: 'NewPassword123!'
        });
      
      expect(statusCode).toBe(400);
    });
  });

  describe('GET /api/users (Admin)', () => {
    it('should return 403 for non-admin users', async () => {
      const { statusCode } = await request(app)
        .get('/api/users')
        .set('Authorization', `Bearer ${authToken}`);
      
      expect(statusCode).toBe(403);
    });

    it('should return list of users for admin', async () => {
      const { statusCode, body } = await request(app)
        .get('/api/users')
        .set('Authorization', `Bearer ${adminToken}`);
      
      expect(statusCode).toBe(200);
      expect(Array.isArray(body.data)).toBe(true);
      expect(body).toHaveProperty('pagination');
    });
  });

  describe('PUT /api/users/:userId/status (Admin)', () => {
    it('should update user status', async () => {
      const { statusCode, body } = await request(app)
        .put(`/api/users/${userId}/status`)
        .set('Authorization', `Bearer ${adminToken}`)
        .send({ isActive: false });
      
      expect(statusCode).toBe(200);
      
      // Verify the user was deactivated
      const updatedUser = await findUserByEmail(testUser.email);
      expect(updatedUser?.isActive).toBe(false);
    });
  });
});
