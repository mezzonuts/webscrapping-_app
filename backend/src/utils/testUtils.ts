import bcrypt from 'bcryptjs';
import { User } from '../models/user.model';

export const hashPassword = async (password: string): Promise<string> => {
  const salt = await bcrypt.genSalt(10);
  return bcrypt.hash(password, salt);
};

export interface CreateUserData {
  name: string;
  email: string;
  password: string;
  role: 'ADMIN' | 'USER' | 'GUEST';
  isActive: boolean;
  lastLoginAt?: Date | null;
}

export const createTestUser = async (userData: CreateUserData): Promise<User> => {
  const { createUser } = await import('../models/user.model');
  return createUser({
    ...userData,
    password: await hashPassword(userData.password),
    lastLoginAt: userData.lastLoginAt || null
  });
};

export const deleteTestUser = async (userId: string): Promise<void> => {
  const { deleteUser } = await import('../models/user.model');
  await deleteUser(userId);
};
