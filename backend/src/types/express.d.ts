import { User } from '../models/user.model';

declare global {
  namespace Express {
    interface Request {
      user?: User;  // This adds the user property to the Request type
    }
  }
}
