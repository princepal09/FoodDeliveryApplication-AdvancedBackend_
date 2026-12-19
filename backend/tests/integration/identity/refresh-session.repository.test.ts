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
import { PrismaClient } from '../../../generated/prisma/client.ts';
import {
  RefreshSession,
  type CreateRefreshSessionProps,
} from '../../../src/modules/identity/domain/entities/refresh-session.entity.ts';

// Import dependency tokens without registering the application's services.
vi.mock(
  '../../../src/infrastructure/container/index.js',
  async () =>
    import('../../../src/infrastructure/container/tokens/index.ts'),
);

import { RefreshSessionRepository } from '../../../src/modules/identity/infrastructure/persistence/prisma/refresh-session.repository.ts';

describe('RefreshSessionRepository integration', () => {
  let prisma: PrismaClient | undefined;
  let repository: RefreshSessionRepository;
  let userId: string | undefined;

  const sessionIds: string[] = [];

  function makeSession(
    overrides: Partial<CreateRefreshSessionProps> = {},
  ): RefreshSession {
    if (!userId) {
      throw new Error('Test user has not been created');
    }

    const id = randomUUID();
    sessionIds.push(id);

    return RefreshSession.create(
      {
        userId,
        tokenHash: `test-token-hash-${randomUUID()}`,
        expiresAt: new Date(Date.now() + 60 * 60 * 1000),
        ipAddress: '127.0.0.1',
        userAgent: 'Vitest',
        ...overrides,
      },
      id,
    );
  }

  // Runs once before this suite.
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

  // Each test gets its own user.
  beforeEach(async () => {
    userId = randomUUID();

    await prisma!.user.create({
      data: {
        id: userId,
        email: `session-test-${userId}@example.com`,
        passwordHash: `$2b$10$${'a'.repeat(53)}`,
        roles: ['CUSTOMER'],
      },
    });
  });

  // Remove only records belonging to this test.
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

  // Runs once after this suite.
  afterAll(async () => {
    await prisma?.$disconnect();
  });

  describe('create', () => {
    it('persists session fields and returns a domain entity', async () => {
      const session = makeSession();

      const result = await repository.create(session);

      expect(result).toBeInstanceOf(RefreshSession);
      expect(result.getId()).toBe(session.getId());
      expect(result.getUserId()).toBe(userId);
      expect(result.getTokenHash()).toBe(session.getTokenHash());
      expect(result.getExpiresAt()).toEqual(session.getExpiresAt());
      expect(result.getIpAddress()).toBe('127.0.0.1');
      expect(result.getUserAgent()).toBe('Vitest');
      expect(result.getLastUsedAt()).toBeNull();
      expect(result.getRevokedAt()).toBeNull();
      expect(result.getCreatedAt()).toEqual(session.getCreatedAt());
      expect(result.getUpdatedAt()).toEqual(session.getUpdatedAt());

      const stored = await prisma!.refreshSession.findUniqueOrThrow({
        where: { id: session.getId() },
      });

      expect(stored).toMatchObject({
        id: session.getId(),
        userId,
        tokenHash: session.getTokenHash(),
        expiresAt: session.getExpiresAt(),
        ipAddress: '127.0.0.1',
        userAgent: 'Vitest',
        lastUsedAt: null,
        revokedAt: null,
        createdAt: session.getCreatedAt(),
        updatedAt: session.getUpdatedAt(),
      });
    });

    it('supports missing optional IP address and user agent', async () => {
      const session = makeSession({
        ipAddress: null,
        userAgent: null,
      });

      await repository.create(session);

      const stored = await repository.findById(session.getId());

      expect(stored).not.toBeNull();
      expect(stored?.getIpAddress()).toBeNull();
      expect(stored?.getUserAgent()).toBeNull();
    });

    it('rejects a duplicate token hash', async () => {
      const first = makeSession();
      await repository.create(first);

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
      const session = makeSession();
      await repository.create(session);

      await expect(
        repository.create(session),
      ).rejects.toMatchObject({
        code: 'P2002',
      });
    });

    it('rejects a session belonging to a nonexistent user', async () => {
      const session = makeSession({
        userId: randomUUID(),
      });

      await expect(
        repository.create(session),
      ).rejects.toMatchObject({
        code: 'P2003',
      });
    });
  });

  describe('findById', () => {
    it('returns the matching session', async () => {
      const session = makeSession();
      await repository.create(session);

      const result = await repository.findById(session.getId());

      expect(result).toBeInstanceOf(RefreshSession);
      expect(result?.getId()).toBe(session.getId());
      expect(result?.getTokenHash()).toBe(session.getTokenHash());
    });

    it('returns null for an unknown session ID', async () => {
      const result = await repository.findById(randomUUID());

      expect(result).toBeNull();
    });
  });

  describe('findByTokenHash', () => {
    it('returns the matching session', async () => {
      const session = makeSession();
      await repository.create(session);

      const result = await repository.findByTokenHash(
        session.getTokenHash(),
      );

      expect(result).toBeInstanceOf(RefreshSession);
      expect(result?.getId()).toBe(session.getId());
      expect(result?.getUserId()).toBe(userId);
    });

    it('returns null for an unknown token hash', async () => {
      const result = await repository.findByTokenHash(
        `missing-${randomUUID()}`,
      );

      expect(result).toBeNull();
    });
  });

  describe('findByUserId', () => {
    it('returns only that user’s sessions, newest first', async () => {
      const older = makeSession();
      const newer = makeSession();

      await repository.create(older);
      await repository.create(newer);

      // Fixed timestamps make the ordering check deterministic.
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

      const result = await repository.findByUserId(userId!);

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
      const result = await repository.findByUserId(userId!);

      expect(result).toEqual([]);
    });

    it('does not return another user’s sessions', async () => {
      const session = makeSession();
      await repository.create(session);

      const result = await repository.findByUserId(randomUUID());

      expect(result).toEqual([]);
    });
  });

  // Uses the spelling currently present in your repository.
  describe('udpate', () => {
    it('persists lastUsedAt after the session is used', async () => {
      const session = makeSession();
      await repository.create(session);

      const usedAt = new Date(
        session.getCreatedAt().getTime() + 1000,
      );

      session.markAsUsed(usedAt);

      const result = await repository.udpate(session);
      const stored = await repository.findById(session.getId());

      expect(result).toBeInstanceOf(RefreshSession);
      expect(result.getLastUsedAt()).toEqual(usedAt);
      expect(stored?.getLastUsedAt()).toEqual(usedAt);
      expect(stored?.getUpdatedAt()).toEqual(usedAt);
    });

    it('persists revocation through the entity', async () => {
      const session = makeSession();
      await repository.create(session);

      const revokedAt = new Date();
      session.revoke(revokedAt);

      await repository.udpate(session);

      const stored = await repository.findById(session.getId());

      expect(stored?.getRevokedAt()).toEqual(revokedAt);
      expect(stored?.isRevoked()).toBe(true);
      expect(stored?.isActive()).toBe(false);
    });

    it('preserves ID, user ID and createdAt', async () => {
      const session = makeSession();
      await repository.create(session);

      session.markAsUsed();

      await repository.udpate(session);

      const stored = await repository.findById(session.getId());

      expect(stored?.getId()).toBe(session.getId());
      expect(stored?.getUserId()).toBe(userId);
      expect(stored?.getCreatedAt()).toEqual(
        session.getCreatedAt(),
      );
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
    it('saves the supplied revocation timestamp', async () => {
      const session = makeSession();
      await repository.create(session);

      const revokedAt = new Date();

      await repository.revoke(session.getId(), revokedAt);

      const stored = await repository.findById(session.getId());

      expect(stored?.getRevokedAt()).toEqual(revokedAt);
      expect(stored?.isRevoked()).toBe(true);
      expect(stored?.isActive()).toBe(false);
    });

    it('does not revoke another session', async () => {
      const first = makeSession();
      const second = makeSession();

      await repository.create(first);
      await repository.create(second);

      await repository.revoke(first.getId(), new Date());

      const stored = await repository.findById(second.getId());

      expect(stored).not.toBeNull();
      expect(stored?.getRevokedAt()).toBeNull();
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