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
import { PrismaClient } from '../../../generated/prisma/client.js';
import {
  createTestUser,
} from '../../factories/user.factory.js';
import {
  createTestRefreshSession,
} from '../../factories/refresh-session.factory.js';

describe('User and RefreshSession relationship', () => {
  let prisma: PrismaClient | undefined;

  const userIds: string[] = [];
  const sessionIds: string[] = [];

  async function seedUser() {
    const id = randomUUID();

    userIds.push(id);

    return createTestUser(prisma!, { id });
  }

  async function seedSession(userId: string) {
    const id = randomUUID();

    sessionIds.push(id);

    return createTestRefreshSession(prisma!, userId, { id });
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

    // Explicit session cleanup also works if the cascade test fails.
    if (sessionIds.length > 0) {
      await prisma.refreshSession.deleteMany({
        where: {
          id: { in: [...sessionIds] },
        },
      });

      sessionIds.length = 0;
    }

    if (userIds.length > 0) {
      await prisma.user.deleteMany({
        where: {
          id: { in: [...userIds] },
        },
      });

      userIds.length = 0;
    }
  });

  afterAll(async () => {
    await prisma?.$disconnect();
  });

  it('allows one user to have multiple sessions', async () => {
    const user = await seedUser();

    const first = await seedSession(user.getId());
    const second = await seedSession(user.getId());

    const storedUser = await prisma!.user.findUniqueOrThrow({
      where: { id: user.getId() },
      include: { refreshSessions: true },
    });

    expect(storedUser.refreshSessions).toHaveLength(2);

    expect(
      storedUser.refreshSessions.map((session) => session.id),
    ).toEqual(
      expect.arrayContaining([
        first.getId(),
        second.getId(),
      ]),
    );
  });

  it('connects a session to the correct user', async () => {
    const user = await seedUser();
    const session = await seedSession(user.getId());

    const storedSession =
      await prisma!.refreshSession.findUniqueOrThrow({
        where: { id: session.getId() },
        include: { user: true },
      });

    expect(storedSession.userId).toBe(user.getId());
    expect(storedSession.user.id).toBe(user.getId());
    expect(storedSession.user.email).toBe(
      user.getEmail().getValue(),
    );
  });

  it('rejects a session for a nonexistent user', async () => {
    await expect(
      seedSession(randomUUID()),
    ).rejects.toMatchObject({
      code: 'P2003',
    });
  });

  it('deletes a user’s sessions when that user is deleted', async () => {
    const user = await seedUser();

    const first = await seedSession(user.getId());
    const second = await seedSession(user.getId());

    // Only delete the user here.
    // The database must delete the related sessions.
    await prisma!.user.delete({
      where: { id: user.getId() },
    });

    const remainingSessions =
      await prisma!.refreshSession.findMany({
        where: {
          id: {
            in: [first.getId(), second.getId()],
          },
        },
      });

    expect(remainingSessions).toEqual([]);
  });

  it('keeps the user and other sessions when one session is deleted', async () => {
    const user = await seedUser();

    const first = await seedSession(user.getId());
    const second = await seedSession(user.getId());

    await prisma!.refreshSession.delete({
      where: { id: first.getId() },
    });

    const storedUser = await prisma!.user.findUniqueOrThrow({
      where: { id: user.getId() },
      include: { refreshSessions: true },
    });

    expect(storedUser.id).toBe(user.getId());
    expect(storedUser.refreshSessions).toHaveLength(1);
    expect(storedUser.refreshSessions[0]?.id).toBe(
      second.getId(),
    );
  });

  it('keeps another user’s sessions when a user is deleted', async () => {
    const firstUser = await seedUser();
    const secondUser = await seedUser();

    const firstSession = await seedSession(firstUser.getId());
    const secondSession = await seedSession(secondUser.getId());

    await prisma!.user.delete({
      where: { id: firstUser.getId() },
    });

    const deletedSession =
      await prisma!.refreshSession.findUnique({
        where: { id: firstSession.getId() },
      });

    const remainingSession =
      await prisma!.refreshSession.findUniqueOrThrow({
        where: { id: secondSession.getId() },
      });

    expect(deletedSession).toBeNull();
    expect(remainingSession.userId).toBe(secondUser.getId());
  });
});