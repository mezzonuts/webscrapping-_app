// Import Prisma client and types from generated client
import { PrismaClient, User as PrismaUser, UserRole } from '../generated/prisma';

// Create a singleton instance of PrismaClient
const prisma = new PrismaClient({
  log: process.env.NODE_ENV === 'development' ? ['query', 'error', 'warn'] : ['error'],
  datasources: {
    db: {
      url: process.env.DATABASE_URL,
    },
  },
});

// Export types for convenience
export type User = PrismaUser;
export { UserRole };

// Export the Prisma client instance
export default prisma;

export const createUser = async (userData: Omit<User, 'id' | 'createdAt' | 'updatedAt'>): Promise<User> => {
  return await prisma.user.create({
    data: {
      email: userData.email,
      password: userData.password,
      name: userData.name,
      role: userData.role,
      isActive: userData.isActive,
      lastLoginAt: userData.lastLoginAt
    }
  });
};

export const findUserByEmail = async (email: string): Promise<User | null> => {
  return await prisma.user.findUnique({
    where: { email }
  });
};

export const findUserById = async (id: string): Promise<User | null> => {
  return await prisma.user.findUnique({
    where: { id }
  });
};

export const updateUser = async (id: string, userData: Partial<User>): Promise<User | null> => {
  return await prisma.user.update({
    where: { id },
    data: {
      ...userData,
      updatedAt: new Date()
    }
  });
};

export const changePassword = async (id: string, newPassword: string): Promise<boolean> => {
  try {
    await prisma.user.update({
      where: { id },
      data: {
        password: newPassword,
        updatedAt: new Date()
      }
    });
    return true;
  } catch (error) {
    console.error('Error changing password:', error);
    return false;
  }
};

export const deactivateUser = async (id: string): Promise<boolean> => {
  try {
    await prisma.user.update({
      where: { id },
      data: {
        isActive: false,
        updatedAt: new Date()
      }
    });
    return true;
  } catch (error) {
    console.error('Error deactivating user:', error);
    return false;
  }
};

export const reactivateUser = async (id: string): Promise<boolean> => {
  try {
    await prisma.user.update({
      where: { id },
      data: {
        isActive: true,
        updatedAt: new Date()
      }
    });
    return true;
  } catch (error) {
    console.error('Error reactivating user:', error);
    return false;
  }
};

interface ListUsersOptions {
  page?: number;
  limit?: number;
  search?: string;
  role?: UserRole;
  isActive?: boolean;
  sortBy?: keyof User;
  sortOrder?: 'asc' | 'desc';
}

export const deleteUser = async (id: string): Promise<boolean> => {
  try {
    await prisma.user.delete({
      where: { id }
    });
    return true;
  } catch (error) {
    console.error('Error deleting user:', error);
    return false;
  }
};

export const listUsers = async (options: ListUsersOptions = {}): Promise<{ 
  users: User[]; 
  total: number;
  page: number;
  limit: number;
  totalPages: number;
}> => {
  const {
    page = 1,
    limit = 10,
    search,
    role,
    isActive,
    sortBy = 'createdAt',
    sortOrder = 'desc'
  } = options;

  const skip = (page - 1) * limit;
  
  // Build the where clause
  const where: any = {};
  
  if (search) {
    where.OR = [
      { email: { contains: search, mode: 'insensitive' as const } },
      { name: { contains: search, mode: 'insensitive' as const } }
    ];
  }
  
  if (role) {
    where.role = role;
  }
  
  if (typeof isActive === 'boolean') {
    where.isActive = isActive;
  }

  try {
    // Get total count and users in parallel
    const [total, users] = await Promise.all([
      prisma.user.count({ where }),
      prisma.user.findMany({
        where,
        skip,
        take: limit,
        orderBy: {
          [sortBy]: sortOrder
        }
      })
    ]);

    const totalPages = Math.ceil(total / limit);

    return {
      users: users as User[],
      total,
      page,
      limit,
      totalPages
    };
  } catch (error) {
    console.error('Error listing users:', error);
    throw new Error('Failed to retrieve users');
  }
};