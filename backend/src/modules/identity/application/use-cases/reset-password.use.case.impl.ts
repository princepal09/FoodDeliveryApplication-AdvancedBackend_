import { inject, injectable } from 'tsyringe';
import { ResetPasswordUseCase } from './reset-password.use.case.js';
import { IdentityTokens } from '../../infrastructure/tokens/identity.token.js';
import type { IPassswordResetRepository } from '../../domain/repositories/reset-password.repository.js';
import { ResetPasswordInput } from '../dto/reset-password.dto.js';
import type { ITokenHasher } from '../../domain/services/token-hasher.js';
import { AuthenticationError } from '../../../../shared/errors/AuthenticationError.js';
import type { IUserRepository } from '../../domain/repositories/user.repository.js';
import type { IPasswordHasher } from '../../domain/services/password-hasher.js';

@injectable()
export class ResetPasswordUseCaseImpl implements ResetPasswordUseCase {
  constructor(
    @inject(IdentityTokens.PasswordResetRepository)
    private readonly passwordResetRepo: IPassswordResetRepository,

    @inject(IdentityTokens.UserRepository)
    private readonly userRepo: IUserRepository,

    @inject(IdentityTokens.TokenHasher)
    private readonly tokenHasher: ITokenHasher,

    @inject(IdentityTokens.PasswordHasher)
    private readonly passwordHasher: IPasswordHasher,
  ) {}

  async execute(input: ResetPasswordInput): Promise<void> {
    const { token, password } = input;

    const hashedToken = this.tokenHasher.hash(token);

    const resetPasswordEntity = await this.passwordResetRepo.findByTokenHash(hashedToken);

    if (!resetPasswordEntity) {
      throw new AuthenticationError('Invalid token or token expired');
    }

    if (resetPasswordEntity.getUpdatedAt()) {
      throw new AuthenticationError('Invalid token or token expired');
    }

    if (resetPasswordEntity.getExpiresAt() <= new Date()) {
      throw new AuthenticationError('Invalid token or token expired');
    }

    const userId = resetPasswordEntity.getUserId();

    const user = await this.userRepo.findById(userId);

    if (!user) {
      throw new AuthenticationError('Invalid token or token expired');
    }

    const newPasswordHash = await this.passwordHasher.hashPassword(password);
    user.changePassword(newPasswordHash);


    const resetPasswordUpdatedAt = new Date()
    resetPasswordEntity.updateUsedAt(resetPasswordUpdatedAt);

    await this.passwordResetRepo.update(resetPasswordEntity)
  
    await this.userRepo.update(user);
  }
}
