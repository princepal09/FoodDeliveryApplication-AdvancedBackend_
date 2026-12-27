import { RefreshSession as PrismaRefreshSession } from '../../../../../../../generated/prisma/client.js';
import { RefreshSession } from '../../../../domain/entities/index.js';

export class RefreshSessionMapper {
  //It converts a Prisma user into your domain RefrehSession entity.
  public static toDomain(prismRefreshSession: PrismaRefreshSession): RefreshSession {
    return RefreshSession.reconstitue(prismRefreshSession.id, {
      userId: prismRefreshSession.userId,
      familyId: prismRefreshSession.familyId,
      tokenHash: prismRefreshSession.tokenHash,
      expiresAt: prismRefreshSession.expiresAt,
      ipAddress: prismRefreshSession.ipAddress,
      userAgent: prismRefreshSession.userAgent,
      lastUsedAt: prismRefreshSession.lastUsedAt,
      revokedAt: prismRefreshSession.revokedAt,
      replacedBySessionId: prismRefreshSession.replaceBySessionId,
      createdAt: prismRefreshSession.createdAt,
      updatedAt: prismRefreshSession.updatedAt,
    });
  }

  // Domain → Database
  // It does the opposite.
  public static toPersistance(session: RefreshSession) {
    return {
      id: session.getId(),
      userId: session.getUserId(),
      familyId: session.getFamilyId(),
      tokenHash: session.getTokenHash(),
      expiresAt: session.getExpiresAt(),
      ipAddress: session.getIpAddress(),
      userAgent: session.getUserAgent(),
      lastUsedAt: session.getLastUsedAt(),
      revokedAt: session.getRevokedAt(),
      replacedBySessionId: session.getReplacedBySessionId(),
      createdAt: session.getCreatedAt(),
      updatedAt: session.getUpdatedAt(),
    };
  }

  public static toUpdatePersistance(session: RefreshSession) {
    return {
      tokenHash: session.getTokenHash(),
      expiresAt: session.getExpiresAt(),
      ipAddress: session.getIpAddress(),
      userAgent: session.getUserAgent(),
      lastUsedAt: session.getLastUsedAt(),
      revokedAt: session.getRevokedAt(),
      replacedBySessionId: session.getReplacedBySessionId(),
      updatedAt: session.getUpdatedAt(),
    };
  }
}
