import type { CurrentUser } from './CurrentUser.types.ts';

declare global {
  namespace Express {
    interface Request {
      user?: CurrentUser;
    }
  }
}

export {};
