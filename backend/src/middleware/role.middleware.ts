import { Request, Response, NextFunction } from 'express';

type UserRole = 'user' | 'admin' | 'superadmin';

export const roleMiddleware = (allowedRoles: UserRole[]) => {
  return (req: Request, res: Response, next: NextFunction) => {
    // @ts-ignore - User is added to request in auth middleware
    const userRole = req.user?.role as UserRole | undefined;
    
    if (!userRole) {
      return res.status(401).json({
        success: false,
        error: 'Authentication required',
      });
    }
    
    if (!allowedRoles.includes(userRole)) {
      return res.status(403).json({
        success: false,
        error: 'Insufficient permissions',
      });
    }
    
    next();
  };
};
