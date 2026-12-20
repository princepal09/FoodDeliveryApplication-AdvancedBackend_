import 'reflect-metadata';
import { randomUUID } from 'node:crypto';
import {
  afterAll,
  afterEach,
  beforeAll,
  describe,
  expect,
  it,
  vi,
} from 'vitest';
import { PrismaPg } from '@prisma/adapter-pg';
import { PrismaClient } from '../../../generated/prisma/client.js';
import { User } from '../../../src/modules/identity/domain/entities/user.entity.js';
import { Email } from '../../../src/modules/identity/domain/value-objects/email.vo.js';
import { PasswordHash } from '../../../src/modules/identity/domain/value-objects/password-hash.vo.js';
import {
  Role,
  USER_STATUS,
} from '../../../src/modules/identity/domain/enums/index.js';
import {
  buildTestUser,
  createTestUser,
  TEST_PASSWORD_HASH,
  type CreateTestUserOptions,
} from '../../factories/user.factory.js';

vi.mock(
  '../../../src/infrastructure/container/index.js',
  async () =>
    import('../../../src/infrastructure/container/tokens/index.js'),
);

import { UserRepository } from '../../../src/modules/identity/infrastructure/persistence/prisma/user.respository.js';

describe('UserRepository integration', () => {
  let prisma: PrismaClient | undefined;
  let repository: UserRepository;

  const userIds: string[] = [];
  const changedHash = `$2b$10$${'b'.repeat(53)}`;

  // Build an unsaved user and track its ID for cleanup.
  function makeUser(
    overrides: CreateTestUserOptions = {},
  ): User {
    const user = buildTestUser(overrides);

    userIds.push(user.getId());

    return user;
  }

  // Insert setup data directly, without using the repository under test.
  async function seedUser(
    overrides: CreateTestUserOptions = {},
  ): Promise<User> {
    const id = overrides.id ?? randomUUID();

    userIds.push(id);

    return createTestUser(prisma!, {
      ...overrides,
      id,
    });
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

    repository = new UserRepository(prisma);
  });

  afterEach(async () => {
    if (!prisma || userIds.length === 0) return;

    await prisma.user.deleteMany({
      where: {
        id: { in: [...userIds] },
      },
    });

    userIds.length = 0;
  });

  afterAll(async () => {
    await prisma?.$disconnect();
  });

  describe('create', () => {
    it('persists all fields and returns a domain User', async () => {
      const user = makeUser({
        roles: [Role.CUSTOMER, Role.DRIVER],
        status: USER_STATUS.SUSPENDED,
        emailVerified: true,
      });

      const result = await repository.create(user);

      expect(result).toBeInstanceOf(User);
      expect(result.getId()).toBe(user.getId());
      expect(result.getEmail().getValue()).toBe(
        user.getEmail().getValue(),
      );
      expect(result.getPasswordHash().getValue()).toBe(
        TEST_PASSWORD_HASH,
      );
      expect(result.getRoles()).toEqual([
        Role.CUSTOMER,
        Role.DRIVER,
      ]);
      expect(result.getStatus()).toBe(USER_STATUS.SUSPENDED);
      expect(result.isEmailVerified()).toBe(true);
      expect(result.getCreatedAt()).toEqual(user.getCreatedAt());
      expect(result.getUpdatedAt()).toEqual(user.getUpdatedAt());

      const stored = await prisma!.user.findUniqueOrThrow({
        where: { id: user.getId() },
      });

      expect(stored).toMatchObject({
        id: user.getId(),
        email: user.getEmail().getValue(),
        passwordHash: TEST_PASSWORD_HASH,
        roles: [Role.CUSTOMER, Role.DRIVER],
        status: USER_STATUS.SUSPENDED,
        emailVerified: true,
        createdAt: user.getCreatedAt(),
        updatedAt: user.getUpdatedAt(),
      });
    });

    it('rejects a duplicate email', async () => {
      const first = await seedUser();

      const duplicate = makeUser({
        email: first.getEmail().getValue(),
      });

      await expect(
        repository.create(duplicate),
      ).rejects.toMatchObject({
        code: 'P2002',
      });
    });

    it('rejects a duplicate ID', async () => {
      const first = await seedUser();

      const duplicate = makeUser({
        id: first.getId(),
        email: `different-${randomUUID()}@example.com`,
      });

      await expect(
        repository.create(duplicate),
      ).rejects.toMatchObject({
        code: 'P2002',
      });
    });
  });

  describe('findById', () => {
    it('returns the matching user', async () => {
      const user = await seedUser();

      const result = await repository.findById(user.getId());

      expect(result).toBeInstanceOf(User);
      expect(result?.getId()).toBe(user.getId());
      expect(result?.getEmail().getValue()).toBe(
        user.getEmail().getValue(),
      );
    });

    it('returns null for an unknown UUID', async () => {
      await expect(
        repository.findById(randomUUID()),
      ).resolves.toBeNull();
    });
  });

  describe('findByEmail', () => {
    it('returns the matching user', async () => {
      const user = await seedUser();

      const result = await repository.findByEmail(user.getEmail());

      expect(result).toBeInstanceOf(User);
      expect(result?.getId()).toBe(user.getId());
    });

    it('returns null for an unknown email', async () => {
      const email = Email.create(
        `missing-${randomUUID()}@example.com`,
      );

      await expect(
        repository.findByEmail(email),
      ).resolves.toBeNull();
    });

    it('finds an email normalized by the Email value object', async () => {
      const user = await seedUser();

      const email = Email.create(
        `  ${user.getEmail().getValue().toUpperCase()}  `,
      );

      const result = await repository.findByEmail(email);

      expect(result?.getId()).toBe(user.getId());
    });
  });

  describe('existsByEmail', () => {
    it('returns true for an existing email', async () => {
      const user = await seedUser();

      await expect(
        repository.existsByEmail(user.getEmail()),
      ).resolves.toBe(true);
    });

    it('returns false for an unknown email', async () => {
      const email = Email.create(
        `missing-${randomUUID()}@example.com`,
      );

      await expect(
        repository.existsByEmail(email),
      ).resolves.toBe(false);
    });
  });

  describe('udpate', () => {
    it('persists a changed password hash', async () => {
      const user = await seedUser();

      user.changePassword(PasswordHash.create(changedHash));

      const result = await repository.udpate(user);

      const stored = await prisma!.user.findUniqueOrThrow({
        where: { id: user.getId() },
      });

      expect(result).toBeInstanceOf(User);
      expect(result.getPasswordHash().getValue()).toBe(changedHash);
      expect(stored.passwordHash).toBe(changedHash);
    });

    it('persists roles, status and email verification', async () => {
      const user = await seedUser();

      user.assignRole(Role.DRIVER);
      user.suspend(user.getEmail().getValue());
      user.verifyEmail();

      await repository.udpate(user);

      const stored = await prisma!.user.findUniqueOrThrow({
        where: { id: user.getId() },
      });

      expect(stored.roles).toEqual([
        Role.CUSTOMER,
        Role.DRIVER,
      ]);
      expect(stored.status).toBe(USER_STATUS.SUSPENDED);
      expect(stored.emailVerified).toBe(true);
    });

    it('persists a changed email', async () => {
      const user = await seedUser();
      const newEmail = `updated-${randomUUID()}@example.com`;

      const changed = makeUser({
        id: user.getId(),
        email: newEmail,
        createdAt: user.getCreatedAt(),
      });

      await repository.udpate(changed);

      const stored = await prisma!.user.findUniqueOrThrow({
        where: { id: user.getId() },
      });

      expect(stored.email).toBe(newEmail);

      await expect(
        repository.findByEmail(user.getEmail()),
      ).resolves.toBeNull();
    });

    it('preserves ID and createdAt and advances updatedAt', async () => {
      const past = new Date('2020-01-01T00:00:00.000Z');

      const user = await seedUser({
        createdAt: past,
        updatedAt: past,
      });

      user.verifyEmail();

      await repository.udpate(user);

      const stored = await prisma!.user.findUniqueOrThrow({
        where: { id: user.getId() },
      });

      expect(stored.id).toBe(user.getId());
      expect(stored.createdAt).toEqual(past);
      expect(stored.updatedAt.getTime()).toBeGreaterThan(
        past.getTime(),
      );
    });

    it('rejects updating a nonexistent user', async () => {
      const user = makeUser();

      await expect(
        repository.udpate(user),
      ).rejects.toMatchObject({
        code: 'P2025',
      });
    });

    it('rejects an email belonging to another user', async () => {
      const first = await seedUser();
      const second = await seedUser();

      const changed = makeUser({
        id: second.getId(),
        email: first.getEmail().getValue(),
      });

      await expect(
        repository.udpate(changed),
      ).rejects.toMatchObject({
        code: 'P2002',
      });

      const stored = await prisma!.user.findUniqueOrThrow({
        where: { id: second.getId() },
      });

      expect(stored.email).toBe(second.getEmail().getValue());
    });
  });
});