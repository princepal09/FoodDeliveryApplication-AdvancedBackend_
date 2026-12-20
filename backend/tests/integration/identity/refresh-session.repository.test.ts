import 'reflect-metadata';
import { randomUUID } from 'node:crypto';
import {
  afterAll,
  afterEach,
  beforeAll,
  beforeEach,
  describe,
  expect,
  it,
  vi,
} from 'vitest';
import { PrismaPg } from '@prisma/adapter-pg';
import { PrismaClient } from '../../../generated/prisma/client.js';
import { RefreshSession } from '../../../src/modules/identity/domain/entities/refresh-session.entity.js';
import { createTestUser } from '../../factories/user.factory.js';
import {
  buildTestRefreshSession,
  createTestRefreshSession,
  type CreateTestRefreshSessionOptions,
} from '../../factories/refresh-session.factory.js';

vi.mock(
  '../../../src/infrastructure/container/index.js',
  async () =>
    import('../../../src/infrastructure/container/tokens/index.js'),
);

import { RefreshSessionRepository } from '../../../src/modules/identity/infrastructure/persistence/prisma/refresh-session.repository.js';

describe('RefreshSessionRepository integration', () => {
  let prisma: PrismaClient | undefined;
  let repository: RefreshSessionRepository;
  let userId: string | undefined;

  const sessionIds: string[] = [];

  function requireUserId(): string {
    if (!userId) {
      throw new Error('Test user has not been created');
    }

    return userId;
  }

  // Build an unsaved session for testing repository.create().
  function makeSession(
    overrides: CreateTestRefreshSessionOptions = {},
    ownerId: string = requireUserId(),
  ): RefreshSession {
    const session = buildTestRefreshSession(ownerId, overrides);

    sessionIds.push(session.getId());

    return session;
  }

  // Insert setup data directly for lookup/update/revoke tests.
  async function seedSession(
    overrides: CreateTestRefreshSessionOptions = {},
  ): Promise<RefreshSession> {
    const id = overrides.id ?? randomUUID();

    sessionIds.push(id);

    return createTestRefreshSession(
      prisma!,
      requireUserId(),
      {
        ...overrides,
        id,
      },
    );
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

    repository = new RefreshSessionRepository(prisma);
  });

  beforeEach(async () => {
    // Track the ID before inserting, so cleanup knows it
    // even if setup fails after the insert.
    userId = randomUUID();

    await createTestUser(prisma!, {
      id: userId,
    });
  });

  afterEach(async () => {
    if (!prisma) return;

    if (sessionIds.length > 0) {
      await prisma.refreshSession.deleteMany({
        where: {
          id: { in: [...sessionIds] },
        },
      });

      sessionIds.length = 0;
    }

    if (userId) {
      await prisma.user.deleteMany({
        where: { id: userId },
      });

      userId = undefined;
    }
  });

  afterAll(async () => {
    await prisma?.$disconnect();
  });

  describe('create', () => {
    it('persists all fields and returns a domain session', async () => {
      const session = makeSession();

      const result = await repository.create(session);

      expect(result).toBeInstanceOf(RefreshSession);
      expect(result.getId()).toBe(session.getId());
      expect(result.getUserId()).toBe(userId);
      expect(result.getTokenHash()).toBe(session.getTokenHash());
      expect(result.getExpiresAt()).toEqual(session.getExpiresAt());
      expect(result.getIpAddress()).toBe('127.0.0.1');
      expect(result.getUserAgent()).toBe('vitest');
      expect(result.getLastUsedAt()).toBeNull();
      expect(result.getRevokedAt()).toBeNull();
      expect(result.getCreatedAt()).toEqual(session.getCreatedAt());
      expect(result.getUpdatedAt()).toEqual(session.getUpdatedAt());

      const stored =
        await prisma!.refreshSession.findUniqueOrThrow({
          where: { id: session.getId() },
        });

      expect(stored).toMatchObject({
        id: session.getId(),
        userId,
        tokenHash: session.getTokenHash(),
        expiresAt: session.getExpiresAt(),
        ipAddress: '127.0.0.1',
        userAgent: 'vitest',
        lastUsedAt: null,
        revokedAt: null,
        createdAt: session.getCreatedAt(),
        updatedAt: session.getUpdatedAt(),
      });
    });

    it('supports null IP address and user agent', async () => {
      const session = makeSession({
        ipAddress: null,
        userAgent: null,
      });

      await repository.create(session);

      const stored =
        await prisma!.refreshSession.findUniqueOrThrow({
          where: { id: session.getId() },
        });

      expect(stored.ipAddress).toBeNull();
      expect(stored.userAgent).toBeNull();
    });

    it('rejects a duplicate token hash', async () => {
      const first = await seedSession();

      const duplicate = makeSession({
        tokenHash: first.getTokenHash(),
      });

      await expect(
        repository.create(duplicate),
      ).rejects.toMatchObject({
        code: 'P2002',
      });
    });

    it('rejects a duplicate session ID', async () => {
      const first = await seedSession();

      const duplicate = makeSession({
        id: first.getId(),
      });

      await expect(
        repository.create(duplicate),
      ).rejects.toMatchObject({
        code: 'P2002',
      });
    });

    it('rejects a session for a nonexistent user', async () => {
      const session = makeSession({}, randomUUID());

      await expect(
        repository.create(session),
      ).rejects.toMatchObject({
        code: 'P2003',
      });
    });
  });

  describe('findById', () => {
    it('returns the matching session', async () => {
      const session = await seedSession();

      const result = await repository.findById(session.getId());

      expect(result).toBeInstanceOf(RefreshSession);
      expect(result?.getId()).toBe(session.getId());
      expect(result?.getTokenHash()).toBe(session.getTokenHash());
    });

    it('returns null for an unknown session ID', async () => {
      await expect(
        repository.findById(randomUUID()),
      ).resolves.toBeNull();
    });
  });

  describe('findByTokenHash', () => {
    it('returns the matching session', async () => {
      const session = await seedSession();

      const result = await repository.findByTokenHash(
        session.getTokenHash(),
      );

      expect(result).toBeInstanceOf(RefreshSession);
      expect(result?.getId()).toBe(session.getId());
      expect(result?.getUserId()).toBe(userId);
    });

    it('returns null for an unknown token hash', async () => {
      await expect(
        repository.findByTokenHash(`missing-${randomUUID()}`),
      ).resolves.toBeNull();
    });
  });

  describe('findByUserId', () => {
    it('returns the user’s sessions newest first', async () => {
      const older = await seedSession();
      const newer = await seedSession();

      // Use distinct fixed dates to make ordering predictable.
      await prisma!.refreshSession.update({
        where: { id: older.getId() },
        data: {
          createdAt: new Date('2020-01-01T00:00:00.000Z'),
        },
      });

      await prisma!.refreshSession.update({
        where: { id: newer.getId() },
        data: {
          createdAt: new Date('2020-01-02T00:00:00.000Z'),
        },
      });

      const result = await repository.findByUserId(
        requireUserId(),
      );

      expect(result).toHaveLength(2);
      expect(result?.map((session) => session.getId())).toEqual([
        newer.getId(),
        older.getId(),
      ]);

      for (const session of result ?? []) {
        expect(session).toBeInstanceOf(RefreshSession);
        expect(session.getUserId()).toBe(userId);
      }
    });

    it('returns an empty array when the user has no sessions', async () => {
      await expect(
        repository.findByUserId(requireUserId()),
      ).resolves.toEqual([]);
    });

    it('does not return another user’s sessions', async () => {
      await seedSession();

      await expect(
        repository.findByUserId(randomUUID()),
      ).resolves.toEqual([]);
    });
  });

  describe('udpate', () => {
    it('persists lastUsedAt and updatedAt', async () => {
      const session = await seedSession();

      const usedAt = new Date(
        session.getCreatedAt().getTime() + 1000,
      );

      session.markAsUsed(usedAt);

      const result = await repository.udpate(session);

      const stored =
        await prisma!.refreshSession.findUniqueOrThrow({
          where: { id: session.getId() },
        });

      expect(result).toBeInstanceOf(RefreshSession);
      expect(result.getLastUsedAt()).toEqual(usedAt);
      expect(stored.lastUsedAt).toEqual(usedAt);
      expect(stored.updatedAt).toEqual(usedAt);
    });

    it('persists revocation through the entity', async () => {
      const session = await seedSession();
      const revokedAt = new Date();

      session.revoke(revokedAt);

      await repository.udpate(session);

      const stored =
        await prisma!.refreshSession.findUniqueOrThrow({
          where: { id: session.getId() },
        });

      expect(stored.revokedAt).toEqual(revokedAt);
    });

    it('preserves ID, user ID and createdAt', async () => {
      const session = await seedSession();

      session.markAsUsed();

      await repository.udpate(session);

      const stored =
        await prisma!.refreshSession.findUniqueOrThrow({
          where: { id: session.getId() },
        });

      expect(stored.id).toBe(session.getId());
      expect(stored.userId).toBe(userId);
      expect(stored.createdAt).toEqual(session.getCreatedAt());
    });

    it('rejects updating a nonexistent session', async () => {
      const session = makeSession();

      await expect(
        repository.udpate(session),
      ).rejects.toMatchObject({
        code: 'P2025',
      });
    });
  });

  describe('revoke', () => {
    it('persists the supplied revocation timestamp', async () => {
      const session = await seedSession();
      const revokedAt = new Date();

      await repository.revoke(session.getId(), revokedAt);

      const stored =
        await prisma!.refreshSession.findUniqueOrThrow({
          where: { id: session.getId() },
        });

      expect(stored.revokedAt).toEqual(revokedAt);
    });

    it('does not revoke another session', async () => {
      const first = await seedSession();
      const second = await seedSession();

      await repository.revoke(first.getId(), new Date());

      const stored =
        await prisma!.refreshSession.findUniqueOrThrow({
          where: { id: second.getId() },
        });

      expect(stored.revokedAt).toBeNull();
    });

    it('rejects revoking a nonexistent session', async () => {
      await expect(
        repository.revoke(randomUUID(), new Date()),
      ).rejects.toMatchObject({
        code: 'P2025',
      });
    });
  });
});