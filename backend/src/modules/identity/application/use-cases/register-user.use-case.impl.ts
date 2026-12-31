import { RegisterUserUseCase } from './index.js';
import { RegisterUserResult } from '../dto/register-user-result.dto.js';
import { RegisterUserInput } from '../dto/register-user.dto.js';
import { inject, injectable } from 'tsyringe';
import { Email } from '../../domain/value-objects/email.vo.js';
import { IdentityTokens } from '../../infrastructure/tokens/identity.token.js';
import { User } from '../../domain/entities/user.entity.js';
import type { IJwtService, ITokenHasher, IPasswordHasher } from '../../domain/services/index.js';
import { TokenType } from '../../domain/enums/token-type.enum.js';
import { env } from '../../../../app/config/env.config.js';
import { IdentityTransaction } from '../../infrastructure/persistence/prisma/identity.transaction.js';
import { EmailAlreadyRegisteredError } from '../../domain/errors/email-alredy-register.error.js';
import { RefreshSession } from '../../domain/entities/refresh-session.entity.js';
import crypto from 'node:crypto';
import { VerifyEmail } from '../../domain/entities/verify-email.entity.js';
import type { IVerifyEmailRepository } from '../../domain/repositories/verify-email.repository.js';
import type { IEmailJobQueue } from '../services/email-job-queue.js';

@injectable()
export class RegisterUserUseCaseImpl implements RegisterUserUseCase {
  constructor(
    @inject(IdentityTokens.PasswordHasher)
    private readonly passwordHasher: IPasswordHasher,

    @inject(IdentityTokens.EmailJobQueue)
    private readonly emailJobQueue: IEmailJobQueue,

    @inject(IdentityTokens.VerifyEmailRepository)
    private readonly verifyEmailRepo: IVerifyEmailRepository,

    @inject(IdentityTokens.JwtService)
    private readonly jwtService: IJwtService,

    @inject(IdentityTokens.TokenHasher)
    private readonly tokenHasher: ITokenHasher,

    @inject(IdentityTokens.Transaction)
    private readonly transaction: IdentityTransaction,

    // @inject(InfrastructureTokens.EmailService)
    // private readonly emailService: EmailService,
  ) {}

  async execute(input: RegisterUserInput): Promise<RegisterUserResult> {
    const email = Email.create(input.email);

    const passwordHash = await this.passwordHasher.hashPassword(input.password);

    // const newUser = await this.userRepo.create(user);
    const user = User.create({
      email,
      passwordHash,
    });

    const accessTokenIssuedAt = Math.floor(Date.now() / 1000);

    const accessToken = await this.jwtService.signAccessToken({
      sub: user.getId(),
      roles: user.getRoles(),
      type: TokenType.ACCESS,
      iat: accessTokenIssuedAt,
      exp: env.JWT_ACCESS_EXPIRES_IN,
      iss: env.JWT_ISSUER,
      aud: env.JWT_AUDIENCE,
    });

    const refreshTokenIssuedAt = Math.floor(Date.now() / 1000);

    const refreshToken = await this.jwtService.signRefreshToken({
      sub: user.getId(),
      roles: user.getRoles(),
      type: TokenType.REFRESH,
      iat: refreshTokenIssuedAt,
      exp: env.JWT_REFRESH_EXPIRES_IN,
      iss: env.JWT_ISSUER,
      aud: env.JWT_AUDIENCE,
    });

    const hashedRefreshToken = this.tokenHasher.hash(refreshToken);

    const refreshSessionExpiresAt = new Date(Date.now() + env.JWT_REFRESH_EXPIRES_IN * 1000);
    const newUser = await this.transaction.execute(
      async ({ userRepository, refreshSessionRepository }) => {
        const existingUser = await userRepository.existsByEmail(email);

        if (existingUser) {
          throw new EmailAlreadyRegisteredError();
        }

        const createdUser = await userRepository.create(user);

        const refreshSession = RefreshSession.create(
          {
            userId: createdUser.getId(),
            familyId: crypto.randomUUID(),
            tokenHash: hashedRefreshToken,
            expiresAt: refreshSessionExpiresAt,
            ipAddress: null,
            userAgent: null,
          },
          crypto.randomUUID(),
        );

        await refreshSessionRepository.create(refreshSession);

        return createdUser;
      },
    );

    const rawEmailVerificationToken = crypto.randomBytes(32).toString('hex');
    const emailVerificationTokenHash = this.tokenHasher.hash(rawEmailVerificationToken);
    const verifyEmailTokenExpiresAt = new Date(Date.now() + 15 * 60 * 1000);

    const verifyEmail = VerifyEmail.create({
      userId: newUser.getId(),
      tokenHash: emailVerificationTokenHash,
      expiresAt: verifyEmailTokenExpiresAt,
    });

    await this.verifyEmailRepo.create(verifyEmail);

    const verificationUrl = `${env.FRONTEND_URL}/verify-email/${rawEmailVerificationToken}`;


     // Email queue
    await this.emailJobQueue.enqueueVerificationEmail({
      userId: newUser.getId(),
      email: newUser.getEmail().getValue(),
      verificationUrl,
    });

    return {
      user: {
        id: newUser.getId(),
        email: newUser.getEmail().getValue(),
        roles: newUser.getRoles(),
        status: newUser.getStatus(),
        emailVerified: newUser.isEmailVerified(),
      },
      accessToken,
      refreshToken,
    };
  }
}
