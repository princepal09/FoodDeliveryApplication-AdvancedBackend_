import { inject, injectable } from 'tsyringe';
import { LogoutUserUseCase } from './logout-user.use.case.js';
import { IdentityTokens } from '../../infrastructure/tokens/identity.token.js';
import type { IRefreshSessionRepository } from '../../domain/repositories/refresh.session-repository.js';
import { LogoutUserInput } from '../dto/logout-user.dto.js';
import { LogoutUserResult } from '../dto/logout-user.result.dto.js';
import type { ITokenHasher } from '../../domain/services/token-hasher.js';

@injectable()
export class LogoutUserUseCaseImpl implements LogoutUserUseCase {
  constructor(

    @inject(IdentityTokens.RefreshSessionRepository)
    private readonly refreshSessionRepo: IRefreshSessionRepository,

    @inject(IdentityTokens.TokenHasher)
    private readonly tokenHasher: ITokenHasher,
  ) {}

  async execute(input: LogoutUserInput): Promise<LogoutUserResult> {
    const tokenHash = this.tokenHasher.hash(input.refreshToken);

    await this.refreshSessionRepo.revokeByTokenHash(tokenHash, new Date());

    return {
      success: true,
    };
  }
}
