import { Request, Response } from 'express';
import bcrypt from 'bcryptjs';
import * as userModel from '../models/user.model';
import { User } from '../models/user.model';

export const getProfile = async (req: Request, res: Response) => {
  try {
    // @ts-ignore - user is attached to request by auth middleware
    const userId = req.user.id;
    const user = await userModel.findUserById(userId);
    
    if (!user) {
      return res.status(404).json({ error: 'User not found' });
    }

    // Don't send password hash to client
    const { password, ...userWithoutPassword } = user;
    res.json(userWithoutPassword);
  } catch (error) {
    console.error('Error fetching user profile:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
};

export const updateProfile = async (req: Request, res: Response) => {
  try {
    // @ts-ignore - user is attached to request by auth middleware
    const userId = req.user.id;
    const { name, email } = req.body;

    const updatedUser = await userModel.updateUser(userId, { name, email });
    
    if (!updatedUser) {
      return res.status(404).json({ error: 'User not found' });
    }

    const { password, ...userWithoutPassword } = updatedUser;
    res.json(userWithoutPassword);
  } catch (error) {
    console.error('Error updating profile:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
};

export const changePassword = async (req: Request, res: Response) => {
  try {
    // @ts-ignore - user is attached to request by auth middleware
    const userId = req.user.id;
    const { currentPassword, newPassword } = req.body;

    // Get user to verify current password
    const user = await userModel.findUserById(userId);
    if (!user) {
      return res.status(404).json({ error: 'User not found' });
    }

    // Verify current password
    const isMatch = await bcrypt.compare(currentPassword, user.password);
    if (!isMatch) {
      return res.status(400).json({ error: 'Current password is incorrect' });
    }

    // Hash and save new password
    const hashedPassword = await bcrypt.hash(newPassword, 10);
    await userModel.changePassword(userId, hashedPassword);

    res.json({ message: 'Password updated successfully' });
  } catch (error) {
    console.error('Error changing password:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
};

// Admin only routes
export const getAllUsers = async (req: Request, res: Response) => {
  try {
    const page = parseInt(req.query.page as string) || 1;
    const limit = parseInt(req.query.limit as string) || 10;
    const search = req.query.search as string;
    const role = req.query.role as string;
    const isActive = req.query.isActive ? req.query.isActive === 'true' : undefined;
    const sortBy = req.query.sortBy as string || 'created_at';
    const sortOrder = (req.query.sortOrder as string || 'desc').toLowerCase() === 'asc' ? 'asc' : 'desc';
    
    const result = await userModel.listUsers({
      page,
      limit,
      search,
      role,
      isActive,
      sortBy: sortBy as keyof User,
      sortOrder: sortOrder as 'asc' | 'desc'
    });
    
    // Remove password hashes from response
    const usersWithoutPasswords = result.users.map(({ password, ...user }) => user);
    
    res.json({
      data: usersWithoutPasswords,
      pagination: {
        page: result.page,
        limit: result.limit,
        total: result.total,
        totalPages: result.totalPages
      }
    });
  } catch (error) {
    console.error('Error fetching users:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
};

export const updateUserStatus = async (req: Request, res: Response) => {
  try {
    const { userId } = req.params;
    const { isActive } = req.body;

    if (typeof isActive !== 'boolean') {
      return res.status(400).json({ error: 'isActive must be a boolean' });
    }

    const updateFn = isActive ? userModel.reactivateUser : userModel.deactivateUser;
    const success = await updateFn(userId);
    
    if (!success) {
      return res.status(404).json({ error: 'User not found' });
    }

    res.json({ 
      message: `User ${isActive ? 'activated' : 'deactivated'} successfully` 
    });
  } catch (error) {
    console.error('Error updating user status:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
};
