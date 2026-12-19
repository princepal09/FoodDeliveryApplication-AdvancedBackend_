import { getPrismaClient } from './test.database.ts';
import {
  RefreshSessionRepository,
  UserRepository,
} from '../../src/modules/identity/infrastructure/persistence/prisma';

export const createRepositoryTestContext = () => {
  const prisma = getPrismaClient();
  const userRepository = new UserRepository(prisma);
  const refreshSessionRepository = new RefreshSessionRepository(prisma);

  return {
    prisma,
    userRepository,
    refreshSessionRepository,
  };
};
  