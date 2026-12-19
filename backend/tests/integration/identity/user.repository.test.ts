import 'reflect-metadata';
import { randomUUID } from 'node:crypto';
import { afterAll, afterEach, beforeAll, describe, expect, it, vi } from 'vitest';
import { PrismaPg } from '@prisma/adapter-pg';
import { PrismaClient } from '../../../generated/prisma/client.ts';
import { User } from '../../../src/modules/identity/domain/entities/user.entity.ts';
import { Email } from '../../../src/modules/identity/domain/value-objects/email.vo.ts';
import { PasswordHash } from '../../../src/modules/identity/domain/value-objects/password-hash.vo.ts';
import { Role, USER_STATUS } from '../../../src/modules/identity/domain/enums/index.ts';

// Avoid registering the application's dependencies when importing the repository.
vi.mock(
  '../../../src/infrastructure/container/index.js',
  async () => import('../../../src/infrastructure/container/tokens/index.ts'),
);

import { UserRepository } from '../../../src/modules/identity/infrastructure/persistence/prisma/user.respository.ts';

describe('UserRepository integration', () => {
  let prisma: PrismaClient | undefined;
  let repository: UserRepository;

  const createdIds: string[] = [];

  // Valid bcrypt-format fixtures; these tests do not verify passwords.
  const originalHash = `$2b$10$${'a'.repeat(53)}`;
  const changedHash = `$2b$10$${'b'.repeat(53)}`;

  function makeUser(overrides: Partial<ConstructorParameters<typeof User>[0]> = {}): User {
    const id = overrides.id ?? randomUUID();
    createdIds.push(id);

    return new User({
      id,
      email: Email.create(`repository-${id}@example.com`),
      passwordHash: PasswordHash.create(originalHash),
      roles: [Role.CUSTOMER],
      status: USER_STATUS.ACTIVE,
      emailVerified: false,
      ...overrides,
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

    const databaseName = decodeURIComponent(new URL(connectionString).pathname.slice(1));

    if (databaseName !== 'food_deliverytestdb') {
      throw new Error(`Expected food_deliverytestdb, received ${databaseName}`);
    }

    prisma = new PrismaClient({
      adapter: new PrismaPg({ connectionString }),
    });

    await prisma.$connect();

    repository = new UserRepository(prisma);
  });

  afterEach(async () => {
    if (!prisma || createdIds.length === 0) return;

    await prisma.user.deleteMany({
      where: {
        id: { in: [...createdIds] },
      },
    });

    createdIds.length = 0;
  });

  afterAll(async () => {
    await prisma?.$disconnect();
  });

  describe('create', () => {
    it('persists all user fields and returns a domain User', async () => {
      const user = makeUser({
        roles: [Role.CUSTOMER, Role.DRIVER],
        status: USER_STATUS.SUSPENDED,
        emailVerified: true,
      });

      const result = await repository.create(user);

      expect(result).toBeInstanceOf(User);
      expect(result.getId()).toBe(user.getId());
      expect(result.getEmail().getValue()).toBe(user.getEmail().getValue());
      expect(result.getPasswordHash().getValue()).toBe(originalHash);
      expect(result.getRoles()).toEqual([Role.CUSTOMER, Role.DRIVER]);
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
        passwordHash: originalHash,
        roles: [Role.CUSTOMER, Role.DRIVER],
        status: USER_STATUS.SUSPENDED,
        emailVerified: true,
        createdAt: user.getCreatedAt(),
        updatedAt: user.getUpdatedAt(),
      });
    });

    it('rejects a duplicate email', async () => {
      const first = makeUser();
      await repository.create(first);

      const duplicate = makeUser({
        email: first.getEmail(),
      });

      await expect(repository.create(duplicate)).rejects.toMatchObject({
        code: 'P2002',
      });
    });

    it('rejects a duplicate ID', async () => {
      const first = makeUser();
      await repository.create(first);

      const duplicate = makeUser({
        id: first.getId(),
        email: Email.create(`different-${randomUUID()}@example.com`),
      });

      await expect(repository.create(duplicate)).rejects.toMatchObject({
        code: 'P2002',
      });
    });
  });

  describe('findById', () => {
    it('returns the matching user', async () => {
      const user = makeUser();
      await repository.create(user);

      const result = await repository.findById(user.getId());

      expect(result).toBeInstanceOf(User);
      expect(result?.getId()).toBe(user.getId());
      expect(result?.getEmail().getValue()).toBe(user.getEmail().getValue());
    });

    it('returns null for an unknown UUID', async () => {
      const result = await repository.findById(randomUUID());

      expect(result).toBeNull();
    });
  });

  describe('findByEmail', () => {
    it('returns the matching user', async () => {
      const user = makeUser();
      await repository.create(user);

      const result = await repository.findByEmail(user.getEmail());

      expect(result).toBeInstanceOf(User);
      expect(result?.getId()).toBe(user.getId());
    });

    it('returns null for an unknown email', async () => {
      const result = await repository.findByEmail(
        Email.create(`missing-${randomUUID()}@example.com`),
      );

      expect(result).toBeNull();
    });

    it('finds an email normalized by the Email value object', async () => {
      const user = makeUser();
      await repository.create(user);

      const email = Email.create(`  ${user.getEmail().getValue().toUpperCase()}  `);

      const result = await repository.findByEmail(email);

      expect(result?.getId()).toBe(user.getId());
    });
  });

  describe('existsByEmail', () => {
    it('returns true when the email exists', async () => {
      const user = makeUser();
      await repository.create(user);

      await expect(repository.existsByEmail(user.getEmail())).resolves.toBe(true);
    });

    it('returns false when the email does not exist', async () => {
      await expect(
        repository.existsByEmail(Email.create(`missing-${randomUUID()}@example.com`)),
      ).resolves.toBe(false);
    });
  });

  // Matches the current spelling in your implementation.
  describe('udpate', () => {
    it('persists a changed password hash', async () => {
      const user = makeUser();
      await repository.create(user);

      user.changePassword(PasswordHash.create(changedHash));

      const result = await repository.udpate(user);
      const stored = await repository.findById(user.getId());

      expect(result.getPasswordHash().getValue()).toBe(changedHash);
      expect(stored?.getPasswordHash().getValue()).toBe(changedHash);
    });

    it('persists changed roles, status and email verification', async () => {
      const user = makeUser();
      await repository.create(user);

      user.assignRole(Role.DRIVER);
      user.suspend(user.getEmail().getValue());
      user.verifyEmail();

      await repository.udpate(user);

      const stored = await repository.findById(user.getId());

      expect(stored?.getRoles()).toEqual([Role.CUSTOMER, Role.DRIVER]);
      expect(stored?.getStatus()).toBe(USER_STATUS.SUSPENDED);
      expect(stored?.isEmailVerified()).toBe(true);
    });

    it('persists a changed email', async () => {
      const user = makeUser();
      await repository.create(user);

      const newEmail = Email.create(`updated-${randomUUID()}@example.com`);

      const changed = makeUser({
        id: user.getId(),
        email: newEmail,
        createdAt: user.getCreatedAt(),
      });

      await repository.udpate(changed);

      const stored = await repository.findById(user.getId());

      expect(stored?.getEmail().getValue()).toBe(newEmail.getValue());
      await expect(repository.findByEmail(user.getEmail())).resolves.toBeNull();
    });

    it('preserves ID and createdAt and advances updatedAt', async () => {
      const past = new Date('2020-01-01T00:00:00.000Z');
      const user = makeUser({
        createdAt: past,
        updatedAt: past,
      });

      await repository.create(user);

      user.verifyEmail();
      const result = await repository.udpate(user);
      const stored = await repository.findById(user.getId());

      expect(result).toBeInstanceOf(User);
      expect(stored?.getId()).toBe(user.getId());
      expect(stored?.getCreatedAt()).toEqual(past);
      expect(stored!.getUpdatedAt().getTime()).toBeGreaterThan(past.getTime());
    });

    it('rejects updating a nonexistent user', async () => {
      const user = makeUser();

      await expect(repository.udpate(user)).rejects.toMatchObject({
        code: 'P2025',
      });
    });

    it('rejects an email belonging to another user', async () => {
      const first = makeUser();
      const second = makeUser();

      await repository.create(first);
      await repository.create(second);

      const changed = makeUser({
        id: second.getId(),
        email: first.getEmail(),
      });

      await expect(repository.udpate(changed)).rejects.toMatchObject({
        code: 'P2002',
      });

      const stored = await repository.findById(second.getId());

      expect(stored?.getEmail().getValue()).toBe(second.getEmail().getValue());
    });
  });
});
