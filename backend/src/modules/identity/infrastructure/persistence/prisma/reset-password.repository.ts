import { inject, injectable } from 'tsyringe';
import { IPassswordResetRepository } from '../../../domain/repositories/reset-password.repository.js';
import { InfrastructureTokens } from '../../../../../infrastructure/container/index.js';
import type { PrismaExecutor } from '../../../../../infrastructure/database/prisma-client.type.js';
import { ResetPasswordEntity } from '../../../domain/entities/reset-password.entity.js';
import { PasswordResetMapper } from './mappers/reset-password.mapper.js';

@injectable()
export class PasswordResetRepository implements IPassswordResetRepository {
  constructor(
    @inject(InfrastructureTokens.PrismaClient)
    private readonly prisma: PrismaExecutor,
  ) {}

  async create(resetPassword: ResetPasswordEntity): Promise<ResetPasswordEntity> {
    const createdPassword = await this.prisma.passwordReset.create({
      data: {
        id: resetPassword.getId(),
        userId: resetPassword.getUserId(),
        tokenHash: resetPassword.getTokenHash(),
        expiresAt: resetPassword.getExpiresAt(),
      },
    });

    return PasswordResetMapper.toDomain(createdPassword);
  }

  async findByTokenHash(tokenHash: string): Promise<ResetPasswordEntity | null> {
    const resetPassword = await this.prisma.passwordReset.findUnique({
      where: {
        tokenHash
      }
    })

    if (!resetPassword) return null;
    return PasswordResetMapper.toDomain(resetPassword);
  }
}
