import { randomUUID } from 'node:crypto';
import type { PrismaClient } from '../../generated/prisma/client.js';

import { RefreshSession } from '../../src/modules/identity/domain/entities/refresh-session.entity.js';

export type CreateTestRefreshSessionOptions = Partial<{
  id: string;
  tokenHash: string;
  expiresAt: Date;
  lastUsedAt: Date | null;
  revokedAt: Date | null;
  ipAddress: string | null;
  userAgent: string | null;
}>;

/**
 * Builds a RefreshSession in memory.
 * Does not write to the database.
 */
export const buildTestRefreshSession = (
  userId: string,
  overrides: CreateTestRefreshSessionOptions = {},
): RefreshSession => {
  const session = RefreshSession.create(
    {
      userId,
      tokenHash:
        overrides.tokenHash ?? `test-token-hash-${randomUUID()}`,
      expiresAt:
        overrides.expiresAt ??
        new Date(Date.now() + 60 * 60 * 1000),
      ipAddress:
        overrides.ipAddress === undefined
          ? '127.0.0.1'
          : overrides.ipAddress,
      userAgent:
        overrides.userAgent === undefined
          ? 'vitest'
          : overrides.userAgent,
    },
    overrides.id ?? randomUUID(),
  );

  // Apply usage before revocation because revoked sessions
  // cannot be marked as used.
  if (overrides.lastUsedAt != null) {
    session.markAsUsed(overrides.lastUsedAt);
  }

  if (overrides.revokedAt != null) {
    session.revoke(overrides.revokedAt);
  }

  return session;
};

/**
 * Builds and saves a RefreshSession.
 * The referenced user must already exist.
 */
export const createTestRefreshSession = async (
  prisma: PrismaClient,
  userId: string,
  overrides: CreateTestRefreshSessionOptions = {},
): Promise<RefreshSession> => {
  const session = buildTestRefreshSession(userId, overrides);

  await prisma.refreshSession.create({
    data: {
      id: session.getId(),
      userId: session.getUserId(),
      tokenHash: session.getTokenHash(),
      expiresAt: session.getExpiresAt(),
      lastUsedAt: session.getLastUsedAt(),
      revokedAt: session.getRevokedAt(),
      ipAddress: session.getIpAddress(),
      userAgent: session.getUserAgent(),
      createdAt: session.getCreatedAt(),
      updatedAt: session.getUpdatedAt(),
    },
  });

  return session;
};