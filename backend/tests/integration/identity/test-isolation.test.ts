import { randomUUID } from 'node:crypto';
import {
  afterAll,
  afterEach,
  beforeAll,
  describe,
  expect,
  it,
} from 'vitest';
import { PrismaPg } from '@prisma/adapter-pg';
import { PrismaClient } from '../../..//generated/prisma/client.ts';


// These tests intentionally run i  n order to check cleanup between tests.
describe('Test database isolation', () => {
  let prisma: PrismaClient | undefined;

  // Both tests reuse these IDs.
  // They are unique to this execution of the file.
  const userId = randomUUID();
  const sessionId = randomUUID();

  async function createTestData() {
    const user = await prisma!.user.create({
      data: {
        id: userId,
        email: `isolation-${userId}@example.com`,
        passwordHash: `$2b$10$${'a'.repeat(53)}`,
        roles: ['CUSTOMER'],
      },
    });

    const session = await prisma!.refreshSession.create({
      data: {
        id: sessionId,
        userId: user.id,
        tokenHash: `isolation-token-${sessionId}`,
        expiresAt: new Date(Date.now() + 60 * 60 * 1000),
      },
    });

    return { user, session };
  }

  beforeAll(async () => {
    const connectionString = process.env.TEST_DATABASE_URL;

    if (process.env.NODE_ENV !== 'test') {
      throw new Error('Run with NODE_ENV=test');
    }

    if (!connectionString) {
      throw new Error('TEST_DATABASE_URL is missing');
    }

    const databaseName = decodeURIComponent(
      new URL(connectionString).pathname.slice(1),
    );

    if (databaseName !== 'food_deliverytestdb') {
      throw new Error(
        `Expected food_deliverytestdb, received ${databaseName}`,
      );
    }

    prisma = new PrismaClient({
      adapter: new PrismaPg({ connectionString }),
    });

    await prisma.$connect();
  });

  afterEach(async () => {
    if (!prisma) return;

    // Delete the child record before its parent.
    await prisma.refreshSession.deleteMany({
      where: { id: sessionId },
    });

    await prisma.user.deleteMany({
      where: { id: userId },
    });
  });

  afterAll(async () => {
    await prisma?.$disconnect();
  });

  it('creates a user and session for the first test', async () => {
    await createTestData();

    const user = await prisma!.user.findUnique({
      where: { id: userId },
    });

    const session = await prisma!.refreshSession.findUnique({
      where: { id: sessionId },
    });

    expect(user?.id).toBe(userId);
    expect(session?.id).toBe(sessionId);
    expect(session?.userId).toBe(userId);
  });

  it('starts without the first test’s data and can reuse its IDs', async () => {
    const previousUser = await prisma!.user.findUnique({
      where: { id: userId },
    });

    const previousSession =
      await prisma!.refreshSession.findUnique({
        where: { id: sessionId },
      });

    // The first test's afterEach should have deleted both records.
    expect(previousUser).toBeNull();
    expect(previousSession).toBeNull();

    // Reusing the IDs should succeed without duplicate-key errors.
    const { user, session } = await createTestData();

    expect(user.id).toBe(userId);
    expect(session.id).toBe(sessionId);
    expect(session.userId).toBe(userId);
  });
});