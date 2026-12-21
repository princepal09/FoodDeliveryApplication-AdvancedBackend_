import { randomUUID } from 'node:crypto';
import { beforeEach, describe, expect, it } from 'vitest';
import { jwtVerify } from 'jose';

import { JwtTokenFactory } from '../../../src/modules/identity/infrastructure/security/jwt/jwt.token-factory.js';
import { JWTTokenVerifier } from '../../../src/modules/identity/infrastructure/security/jwt/jwt.token-verifier.js';
import type { JwtConfig } from '../../../src/modules/identity/infrastructure/security/jwt/jwt.types.js';
import type { TokenPayload } from '../../../src/modules/identity/domain/services/token-payload.js';
import { TokenType } from '../../../src/modules/identity/domain/enums/token-type.enum.js';
import { Role } from '../../../src/modules/identity/domain/enums/role.enum.js';

const config: JwtConfig = {
  accessTokenSecret:
    'secret-test-access-key-0123456789abcdef',
  refreshTokenSecret:
    'secret-test-refresh-key-0123456789abcdef',
  issuer: 'secret-test-api',
  audience: 'secret-test-client',
  accessTokenExpiresIn: 900,
  refreshTokenExpiresIn: 604800,
};

const tokenCases = [
  {
    name: 'access',
    type: TokenType.ACCESS,
    correctSecret: config.accessTokenSecret,
    otherSecret: config.refreshTokenSecret,
  },
  {
    name: 'refresh',
    type: TokenType.REFRESH,
    correctSecret: config.refreshTokenSecret,
    otherSecret: config.accessTokenSecret,
  },
];

describe.each(tokenCases)(
  'JWT secret selection — $name tokens',
  ({ type, correctSecret, otherSecret }) => {
    let factory: JwtTokenFactory;
    let verifier: JWTTokenVerifier;
    let payload: TokenPayload;

    function createToken(): Promise<string> {
      return type === TokenType.ACCESS
        ? factory.createAccessToken(payload)
        : factory.createRefreshToken(payload);
    }

    function verifyToken(
      token: string,
      instance: JWTTokenVerifier = verifier,
    ) {
      return type === TokenType.ACCESS
        ? instance.verifyAccessToken(token)
        : instance.verifyRefreshToken(token);
    }

    beforeEach(() => {
      factory = new JwtTokenFactory(config);
      verifier = new JWTTokenVerifier(config);

      payload = {
        sub: randomUUID(),
        roles: [Role.CUSTOMER],
        type,
      };
    });

    it('signs using the correct configured secret', async () => {
      const token = await createToken();

      // Verify independently using jose.
      const result = await jwtVerify(
        token,
        new TextEncoder().encode(correctSecret),
        {
          issuer: config.issuer,
          audience: config.audience,
          algorithms: ['HS256'],
        },
      );

      expect(result.payload.sub).toBe(payload.sub);
      expect(result.payload.type).toBe(type);
    });

    it('does not verify using the other token secret', async () => {
      const token = await createToken();

      await expect(
        jwtVerify(
          token,
          new TextEncoder().encode(otherSecret),
          {
            issuer: config.issuer,
            audience: config.audience,
            algorithms: ['HS256'],
          },
        ),
      ).rejects.toMatchObject({
        code: 'ERR_JWS_SIGNATURE_VERIFICATION_FAILED',
      });
    });

    it('verifies through the matching verifier method', async () => {
      const token = await createToken();

      const result = await verifyToken(token);

      expect(result.sub).toBe(payload.sub);
      expect(result.type).toBe(type);
    });

    it('rejects verification when its configured secret changes', async () => {
      const token = await createToken();

      const changedConfig: JwtConfig = {
        ...config,
        ...(type === TokenType.ACCESS
          ? {
              accessTokenSecret:
                'changed-access-test-key-0123456789abcdef',
            }
          : {
              refreshTokenSecret:
                'changed-refresh-test-key-0123456789abcdef',
            }),
      };

      const changedVerifier = new JWTTokenVerifier(changedConfig);

      await expect(
        verifyToken(token, changedVerifier),
      ).rejects.toMatchObject({
        code: 'ERR_JWS_SIGNATURE_VERIFICATION_FAILED',
      });
    });

    it('still verifies when only the other token secret changes', async () => {
      const token = await createToken();

      const changedConfig: JwtConfig = {
        ...config,
        ...(type === TokenType.ACCESS
          ? {
              refreshTokenSecret:
                'changed-refresh-test-key-0123456789abcdef',
            }
          : {
              accessTokenSecret:
                'changed-access-test-key-0123456789abcdef',
            }),
      };

      const changedVerifier = new JWTTokenVerifier(changedConfig);

      const result = await verifyToken(
        token,
        changedVerifier,
      );

      expect(result.sub).toBe(payload.sub);
      expect(result.type).toBe(type);
    });
  },
);