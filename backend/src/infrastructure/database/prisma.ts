import { PrismaPg } from '@prisma/adapter-pg';
import { PrismaClient } from '../../../generated/prisma/client.js';
import { env } from '../../app/config/env.config.js';

export function createPrismaClient(connectionString = env.DATABASE_URL) {
  if (!connectionString) {
    throw new Error('Database connection string is not set');
  }

  const adapter = new PrismaPg({ connectionString });

  return new PrismaClient({
    adapter,
    log: [
      { emit: 'event', level: 'query' },
      { emit: 'stdout', level: 'warn' },
      { emit: 'stdout', level: 'error' },
    ],
  });
}

const prisma = createPrismaClient();

export { prisma };
