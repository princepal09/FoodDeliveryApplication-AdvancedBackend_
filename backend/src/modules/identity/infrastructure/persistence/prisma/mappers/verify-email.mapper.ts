import { EmailVerifications as PrismaVerifyEmail } from '../../../../../../../generated/prisma/client.js';
import { VerifyEmail } from '../../../../domain/entities/verify-email.entity.js';

export class VerifyEmailMapper {
  //It converts a Prisma user into your domain User entity.
  public static toDomain(prismaVerifyEmail: PrismaVerifyEmail): VerifyEmail {
    return VerifyEmail.rehydrate({
      id: prismaVerifyEmail.id,
      userId: prismaVerifyEmail.userId,
      tokenHash: prismaVerifyEmail.tokenHash,
      expiresAt: prismaVerifyEmail.expiresAt,
      verifiedAt: prismaVerifyEmail.verifiedAt,
      createdAt: prismaVerifyEmail.createdAt,
      updatedAt: prismaVerifyEmail.updatedAt,
    });
  }

  // Domain → Database
  // It does the opposite.
  public static toPersistance(verifyEmail: VerifyEmail): PrismaVerifyEmail {
    return {
      id: verifyEmail.getId(),
      userId: verifyEmail.getUserId(),
      tokenHash: verifyEmail.getTokenHash(),
      expiresAt: verifyEmail.getExpiresAt(),
      verifiedAt: verifyEmail.getVerifiedAt(),
      createdAt: verifyEmail.getCreatedAt(),
      updatedAt: verifyEmail.getUpdatedAt(),
    };
  }
}
