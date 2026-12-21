import { RegisterUserUseCase } from './index.js';
import type {
  IRefreshSessionRepository,
  IUserRepository,
} from '../../domain/repositories/index.js';
import { RegisterUserResult } from '../dto/register-user-result.dto.js';
import { RegisterUserInput } from '../dto/register-user.dto.js';
import { inject, injectable } from 'tsyringe';
import { Email } from '../../domain/value-objects/email.vo.js';
import { EmailAlreadyRegisteredError } from '../../domain/errors/email-alredy-register.error.js';
import { IdentityTokens } from '../../infrastructure/tokens/identity.token.js';
import { User } from '../../domain/entities/user.entity.js';
import type { IJwtService, ITokenHasher, IPasswordHasher } from '../../domain/services/index.js';
import { TokenType } from '../../domain/enums/token-type.enum.js';
import { env } from '../../../../app/config/env.config.js';
import { RefreshSession } from '../../domain/entities/refresh-session.entity.js';

@injectable()
export class RegisterUserUseCaseImpl implements RegisterUserUseCase {
  constructor(
    private readonly userRepo: IUserRepository,

    @inject(IdentityTokens.PasswordHasher)
    private readonly passwordHasher: IPasswordHasher,

    @inject(IdentityTokens.JwtService)
    private readonly jwtService: IJwtService,

    @inject(IdentityTokens.TokenHasher)
    private readonly tokenHasher: ITokenHasher,

    @inject(IdentityTokens.RefreshSessionRepository)
    private readonly refrehSessionRepo: IRefreshSessionRepository,
  ) {}

  async execute(input: RegisterUserInput): Promise<RegisterUserResult> {
    const email = Email.create(input.email);

    const existingUser = await this.userRepo.existsByEmail(email);

    if (existingUser) {
      throw new EmailAlreadyRegisteredError();
    }

    const passwordHash = await this.passwordHasher.hashPassword(input.password);

    const user = User.create({
      email,
      passwordHash,
    });

    const newUser = await this.userRepo.create(user);

    const accessToken = await this.jwtService.signAccessToken({
      sub: newUser.getId(),
      roles: newUser.getRoles(),
      type: TokenType.ACCESS,
      iat: Date.now(),
      exp: env.JWT_ACCESS_EXPIRES_IN,
      iss: env.JWT_ISSUER,
      aud: env.JWT_AUDIENCE,
    });

    const refreshToken = await this.jwtService.signRefreshToken({
      sub: newUser.getId(),
      roles: newUser.getRoles(),
      type: TokenType.REFRESH,
      iat: Date.now(),
      exp: env.JWT_REFRESH_EXPIRES_IN,
      iss: env.JWT_ISSUER,
      aud: env.JWT_AUDIENCE,
    });

    const hashedRefreshToken = this.tokenHasher.hash(refreshToken);

    const expiresAt = new Date(Date.now() + env.JWT_REFRESH_EXPIRES_IN * 1000);

    const refreshSession = RefreshSession.create(
      {
        userId: newUser.getId(),
        tokenHash: hashedRefreshToken,
        expiresAt: expiresAt,
        ipAddress: null,
        userAgent: null,
      },
      crypto.randomUUID(),
    );

    await this.refrehSessionRepo.create(refreshSession);

    return {
      user: {
        id: newUser.getId(),
        email: newUser.getEmail().getValue(),
        roles: newUser.getRoles(),
        status: newUser.getStatus(),
        emailVerified: newUser.isEmailVerified(),
      },
      accessToken,
      refreshToken: hashedRefreshToken,
    };
  }
}
