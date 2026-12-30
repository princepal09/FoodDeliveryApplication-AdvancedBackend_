import { PasswordReset as PrismaPasswordReset } from '../../../../../../../generated/prisma/client.js';
import { ResetPasswordEntity } from '../../../../domain/entities/index.js';

export class PasswordResetMapper {
  //It converts a Prisma user into your domain RefrehSession entity.
  public static toDomain(prismaPasswordReset: PrismaPasswordReset): ResetPasswordEntity {
    return ResetPasswordEntity.rehydrate({
      id: prismaPasswordReset.id,
      userId: prismaPasswordReset.userId,
      tokenHash: prismaPasswordReset.tokenHash,
      expiresAt: prismaPasswordReset.expiresAt,
      usedAt: prismaPasswordReset.usedAt,
      createdAt: prismaPasswordReset.createdAt,
      updatedAt: prismaPasswordReset.updatedAt,
    });
  }

  // Domain → Database
  // It does the opposite.
  public static toPersistance(passwordReset: ResetPasswordEntity): PrismaPasswordReset {
    return {
      id: passwordReset.getId(),
      userId: passwordReset.getUserId(),
      tokenHash: passwordReset.getTokenHash(),
      expiresAt: passwordReset.getExpiresAt(),
      usedAt: passwordReset.getUsedAt(),
      createdAt: passwordReset.getCreatedAt(),
      updatedAt: passwordReset.getUpdatedAt(),
    };
  }
}
