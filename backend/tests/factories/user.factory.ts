import { randomUUID } from 'node:crypto';
import type { PrismaClient } from '../../generated/prisma/client.js';

import {
  Role,
  USER_STATUS,
} from '../../src/modules/identity/domain/enums/index.js';

import {
  Email,
  PasswordHash,
} from '../../src/modules/identity/domain/value-objects/index.js';

import { User } from '../../src/modules/identity/domain/entities/user.entity.js';

export type CreateTestUserOptions = Partial<{
  id: string;
  email: string;
  passwordHash: string;
  roles: Role[];
  status: USER_STATUS;
  emailVerified: boolean;
  createdAt: Date;
  updatedAt: Date;
}>;

// A bcrypt-format fixture for persistence tests.
export const TEST_PASSWORD_HASH =
  '$2b$10$N9qo8uLOickgx2ZMRZoMyeIjZAgcfl7p92ldGxad68LJZdL17lhWy';

/**
 * Builds a User in memory.
 * Does not write to the database.
 */
export const buildTestUser = (
  overrides: CreateTestUserOptions = {},
): User => {
  const id = overrides.id ?? randomUUID();
  const now = new Date();

  return new User({
    id,
    email: Email.create(
      overrides.email ?? `test-user-${id}@example.com`,
    ),
    passwordHash: PasswordHash.create(
      overrides.passwordHash ?? TEST_PASSWORD_HASH,
    ),
    roles: overrides.roles ?? [Role.CUSTOMER],
    status: overrides.status ?? USER_STATUS.ACTIVE,
    emailVerified: overrides.emailVerified ?? false,
    createdAt: overrides.createdAt ?? now,
    updatedAt: overrides.updatedAt ?? now,
  });
};

/**
 * Builds a User and saves it using the supplied Prisma client.
 */
export const createTestUser = async (
  prisma: PrismaClient,
  overrides: CreateTestUserOptions = {},
): Promise<User> => {
  const user = buildTestUser(overrides);

  await prisma.user.create({
    data: {
      id: user.getId(),
      email: user.getEmail().getValue(),
      passwordHash: user.getPasswordHash().getValue(),
      roles: user.getRoles(),
      status: user.getStatus(),
      emailVerified: user.isEmailVerified(),
      createdAt: user.getCreatedAt(),
      updatedAt: user.getUpdatedAt(),
    },
  });

  return user;
};