import { container } from 'tsyringe';
import { IdentityTokens } from '../../../modules/identity/infrastructure/tokens/identity.token.js';
import {
  RefreshSessionRepository,
  UserRepository,
} from '../../../modules/identity/infrastructure/persistence/prisma/index.js';
import { BcryptPasswordHasher } from '../../../modules/identity/infrastructure/security/bcrpyt-password-hasher.js';
import { JwtService } from '../../../modules/identity/infrastructure/security/jwt/jwt.service.js';
import { Sha256TokenHasher } from '../../../modules/identity/infrastructure/security/sha256-token-hasher.js';

export const registerIdentity = (): void => {
  container.register(IdentityTokens.UserRepository, {
    useClass: UserRepository,
  });

  container.register(IdentityTokens.RefreshSessionRepository, {
    useClass: RefreshSessionRepository,
  });

  container.registerSingleton(IdentityTokens.PasswordHasher, BcryptPasswordHasher);

  container.registerSingleton(IdentityTokens.JwtService, JwtService);

  container.register(IdentityTokens.TokenHash, {
    useClass: Sha256TokenHasher,
  });
};
