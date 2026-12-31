import { inject, injectable } from 'tsyringe';
import { ForgotPasswordUseCase } from './forgot-password.use.case.js';
import { IdentityTokens } from '../../infrastructure/tokens/identity.token.js';
import type { IUserRepository } from '../../domain/repositories/user.repository.js';
import { ForgotPasswordInput } from '../dto/forgot-password.dto.js';
import { Email } from '../../domain/value-objects/email.vo.js';
import { AuthenticationError } from '../../../../shared/errors/AuthenticationError.js';
import crypto from 'node:crypto';
import type { ITokenHasher } from '../../domain/services/token-hasher.js';
import { env } from '../../../../app/config/env.config.js';
import { ResetPasswordEntity } from '../../domain/entities/reset-password.entity.js';
import type { IPassswordResetRepository } from '../../domain/repositories/reset-password.repository.js';
import type { IEmailJobQueue } from '../services/email-job-queue.js';

@injectable()
export class ForgotPasswordUseCaseImpl implements ForgotPasswordUseCase {
  constructor(
    @inject(IdentityTokens.UserRepository)
    private readonly userRepo: IUserRepository,

    @inject(IdentityTokens.PasswordResetRepository)
    private readonly passwordResetRepo: IPassswordResetRepository,

    @inject(IdentityTokens.TokenHasher)
    private readonly tokenHasher: ITokenHasher,

    @inject(IdentityTokens.EmailJobQueue)
    private readonly emailJobQueue: IEmailJobQueue,
  ) {}

  async execute(input: ForgotPasswordInput): Promise<void> {
    const email = Email.create(input.email);
    const user = await this.userRepo.findByEmail(email);
    if (!user) {
      throw new AuthenticationError('If the email is valid, we will send the password link there');
    }

    const rawResetPasswordToken = crypto.randomBytes(32).toString('hex');
    const hashedResetPasswordToken = this.tokenHasher.hash(rawResetPasswordToken);
    const resetPasswordTokenExpiry = new Date(
      Date.now() + env.RESET_PASSWORD_TOKEN_EXPIRY * 60 * 1000,
    );
    const resetPassword = ResetPasswordEntity.create({
      userId: user.getId(),
      tokenHash: hashedResetPasswordToken,
      expiresAt: resetPasswordTokenExpiry,
    });

    await this.passwordResetRepo.create(resetPassword);

    const resetPasswordUrl = `${env.FRONTEND_URL}/reset-password/${rawResetPasswordToken}`;

    // // make this a background jobs later
    // await this.emailService.sendResetPasswordEmail(user.getEmail().getValue(), resetPasswordUrl);

    await this.emailJobQueue.enqueueResetPasswordEmail({
      userId: user.getId(),
      email: user.getEmail().getValue(),
      resetPasswordUrl,
    });
  }
}
