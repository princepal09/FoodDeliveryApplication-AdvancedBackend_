import { PrismaPg } from '@prisma/adapter-pg';
import { PrismaClient } from '../../generated/prisma/client.ts';

let prisma: PrismaClient | null = null;

export const getPrismaClient = (): PrismaClient => {
  if (!prisma) {
    const connectionString = process.env.DATABASE_URL;

    if (!connectionString) {
      throw new Error('DATABASE_URL is missing for tests');
    }

    const adapter = new PrismaPg({ connectionString });

    prisma = new PrismaClient({ adapter });
  }

  return prisma;
};

export const connectToTestDatabase = async () => {
  const client = getPrismaClient();

  await client.$connect();
  return client;
};

export const disconnectToDatabase = async (): Promise<void> => {
  if (!prisma) return;

  await prisma.$disconnect();
  prisma = null;
};

export const cleanTestDatabase = async (): Promise<void> => {
  const client = getPrismaClient();

  await client.$transaction([
    client.passwordReset.deleteMany(),
    client.emailVerifications.deleteMany(),
    client.refreshSession.deleteMany(),
    client.user.deleteMany(),
  ]);
};
