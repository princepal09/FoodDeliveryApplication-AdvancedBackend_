import { inject, injectable } from 'tsyringe';
import { getCurrentUserResult } from '../dto/get-current-users.result.dto.js';
import type { GetCurrentUserUseCase } from './get-current-user.use.case.js';
import { IdentityTokens } from '../../infrastructure/tokens/identity.token.js';
import type { IUserRepository } from '../../domain/repositories/user.repository.js';
import { NotFoundError } from '../../../../shared/errors/NotFoundError.js';

@injectable()
export class GetCurrentUserUseCaseImpl implements GetCurrentUserUseCase {
  constructor(
    @inject(IdentityTokens.UserRepository)
    private readonly userRepo: IUserRepository,
  ) {}

  async execute(userId: string): Promise<getCurrentUserResult> {
    const user = await this.userRepo.findById(userId);

    if (!user) {
      throw new NotFoundError('User not found');
    }

    return {
      id: user.getId(),
      email: user.getEmail().getValue(),
      roles: user.getRoles(),
      status: user.getStatus(),
      emailVerified: user.isEmailVerified(),
      createdAt: user.getCreatedAt(),
      updatedAt: user.getUpdatedAt(),
    };
  }
}
