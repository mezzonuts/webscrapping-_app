import { Request, Response, NextFunction } from 'express';
import * as userModel from '../models/user.model';

export const isAdmin = async (req: Request, res: Response, next: NextFunction) => {
  try {
    // @ts-ignore - user is attached to request by auth middleware
    const userId = req.user.id;
    const user = await userModel.findUserById(userId);
    
    if (!user) {
      return res.status(404).json({ error: 'User not found' });
    }

    if (user.role !== 'ADMIN') {
      return res.status(403).json({ error: 'Access denied. Admin privileges required.' });
    }

    next();
  } catch (error) {
    console.error('Error in admin check:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
};
