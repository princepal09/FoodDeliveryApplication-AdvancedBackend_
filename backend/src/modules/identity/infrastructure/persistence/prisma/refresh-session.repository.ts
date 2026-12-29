import { inject, injectable } from 'tsyringe';
import { IRefreshSessionRepository } from '../../../domain/repositories/index.js';
import { InfrastructureTokens } from '../../../../../infrastructure/container/index.js';
import { RefreshSession } from '../../../domain/entities/refresh-session.entity.js';
import { RefreshSessionMapper } from './mappers/refresh-session.mapper.js';
import type { PrismaExecutor } from '../../../../../infrastructure/database/prisma-client.type.js';

@injectable()
export class RefreshSessionRepository implements IRefreshSessionRepository {
  constructor(
    @inject(InfrastructureTokens.PrismaClient)
    private readonly prisma: PrismaExecutor,
  ) {}

  async create(refreshSession: RefreshSession): Promise<RefreshSession> {
    const data = RefreshSessionMapper.toPersistance(refreshSession);

    const session = await this.prisma.refreshSession.create({
      data: {
        id: data.id,
        userId: data.userId,
        familyId: data.familyId,
        tokenHash: data.tokenHash,
        expiresAt: data.expiresAt,
        lastUsedAt: data.lastUsedAt ?? undefined,
        revokedAt: data.revokedAt ?? undefined,
        replaceBySessionId: data.replacedBySessionId,
        ipAddress: data.ipAddress ?? undefined,
        userAgent: data.userAgent ?? undefined,
        createdAt: data.createdAt,
        updatedAt: data.updatedAt,
      },
    });
    return RefreshSessionMapper.toDomain(session);
  }

  async findById(id: string): Promise<RefreshSession | null> {
    const session = await this.prisma.refreshSession.findUnique({
      where: {
        id,
      },
    });
    if (!session) return null;
    return RefreshSessionMapper.toDomain(session);
  }

  async findByFamilyId(familyId: string): Promise<RefreshSession[]> {
    const refreshSession = await this.prisma.refreshSession.findMany({
      where: {
        familyId,
      },
      orderBy: {
        createdAt: 'desc',
      },
    });
    return refreshSession.map(RefreshSessionMapper.toDomain);
  }

  async findByTokenHash(tokenHash: string): Promise<RefreshSession | null> {
    const session = await this.prisma.refreshSession.findUnique({
      where: {
        tokenHash,
      },
    });
    if (!session) return null;
    return RefreshSessionMapper.toDomain(session);
  }

  async findByUserId(userId: string): Promise<RefreshSession[] | null> {
    const sessions = await this.prisma.refreshSession.findMany({
      where: {
        userId,
      },
      orderBy: {
        createdAt: 'desc',
      },
    });
    if (!sessions) return null;
    return sessions.map(RefreshSessionMapper.toDomain);
  }

  async udpate(refreshSession: RefreshSession): Promise<RefreshSession> {
    const data = RefreshSessionMapper.toPersistance(refreshSession);
    const updateRefreshSession = await this.prisma.refreshSession.update({
      where: {
        id: refreshSession.getId(),
      },
      data: {
        userId: data.userId,
        familyId: data.familyId,
        tokenHash: data.tokenHash,
        expiresAt: data.expiresAt,
        lastUsedAt: data.lastUsedAt,
        revokedAt: data.revokedAt,
        ipAddress: data.ipAddress,
        replaceBySessionId: data.replacedBySessionId,
        userAgent: data.userAgent,
        updatedAt: data.updatedAt,
      },
    });
    return RefreshSessionMapper.toDomain(updateRefreshSession);
  }

  async revoke(id: string, revokedAt: Date): Promise<void> {
    await this.prisma.refreshSession.update({
      where: {
        id,
      },
      data: {
        revokedAt,
      },
    });
  }

  async revokeFamily(familyId: string, revokedAt: Date): Promise<void> {
    await this.prisma.refreshSession.updateMany({
      where: {
        familyId,
        revokedAt: null,
      },
      data: {
        revokedAt,
      },
    });
  }

  async revokeByTokenHash(tokenHash: string, revokedAt: Date): Promise<void> {
    await this.prisma.refreshSession.update({
      where: {
        tokenHash,
        revokedAt: null,
        expiresAt: {
          gt: revokedAt,
        },
      },
      data: {
        revokedAt,
      },
    });
  }

  async rotate(sessionId: string, replacementSessionId: string, usedAt: Date): Promise<boolean> {
    const result = await this.prisma.refreshSession.updateMany({
      where: {
        id: sessionId,
        revokedAt: null,
        expiresAt: {
          gt: usedAt,
        },
        replaceBySessionId: null,
      },
      data: {
        revokedAt: usedAt,
        lastUsedAt: usedAt,
        replaceBySessionId: replacementSessionId,
      },
    });
    return result.count === 1;
  }

  async revokeAllByUserId(userId: string, revokedAt: Date): Promise<void> {
    await this.prisma.refreshSession.updateMany({
      where: {
        userId,
        revokedAt: null
      },
      data: {
        revokedAt
      }
    })
  }

  
}
