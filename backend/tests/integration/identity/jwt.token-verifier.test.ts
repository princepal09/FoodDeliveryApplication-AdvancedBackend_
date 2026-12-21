import { randomUUID } from 'node:crypto';
import {
  afterEach,
  beforeEach,
  describe,
  expect,
  it,
  vi,
} from 'vitest';
import { SignJWT, type JWTPayload } from 'jose';

import { JWTTokenVerifier } from '../../../src/modules/identity/infrastructure/security/jwt/jwt.token-verifier.js';
import type { JwtConfig } from '../../../src/modules/identity/infrastructure/security/jwt/jwt.types.js';
import { TokenType } from '../../../src/modules/identity/domain/enums/token-type.enum.js';
import { Role } from '../../../src/modules/identity/domain/enums/role.enum.js';
import { JWTSubjectMissingError } from '../../../src/modules/identity/domain/errors/jwt-subject-missing.error.js';
import { JWTInvalidTokenTypeError } from '../../../src/modules/identity/domain/errors/jwt-invalid-token-type.error.js';

const config: JwtConfig = {
  accessTokenSecret:
    'verifier-test-access-secret-0123456789abcdef',
  refreshTokenSecret:
    'verifier-test-refresh-secret-0123456789abcdef',
  issuer: 'verifier-test-api',
  audience: 'verifier-test-client',
  accessTokenExpiresIn: 900,
  refreshTokenExpiresIn: 604800,
};

const tokenCases = [
  {
    name: 'access',
    type: TokenType.ACCESS,
    secret: config.accessTokenSecret,
  },
  {
    name: 'refresh',
    type: TokenType.REFRESH,
    secret: config.refreshTokenSecret,
  },
];

describe.each(tokenCases)(
  'JWTTokenVerifier — $name tokens',
  ({ type, secret }) => {
    let verifier: JWTTokenVerifier;
    let userId: string;

    function verifyToken(token: string) {
      return type === TokenType.ACCESS
        ? verifier.verifyAccessToken(token)
        : verifier.verifyRefreshToken(token);
    }

    async function signToken(
      overrides: JWTPayload = {},
      signingSecret: string = secret,
    ): Promise<string> {
      const now = Math.floor(Date.now() / 1000);

      return new SignJWT({
        sub: userId,
        roles: [Role.CUSTOMER],
        type,
        iss: config.issuer,
        aud: config.audience,
        iat: now,
        exp: now + 60,
        ...overrides,
      })
        .setProtectedHeader({
          alg: 'HS256',
          typ: 'JWT',
        })
        .sign(new TextEncoder().encode(signingSecret));
    }

    beforeEach(() => {
      vi.useFakeTimers({
        toFake: ['Date'],
      });

      vi.setSystemTime(
        new Date('2026-01-01T12:00:00.000Z'),
      );

      verifier = new JWTTokenVerifier(config);
      userId = randomUUID();
    });

    afterEach(() => {
      vi.useRealTimers();
    });

    it('returns the payload of a valid token', async () => {
      const token = await signToken();

      const result = await verifyToken(token);
      const now = Math.floor(Date.now() / 1000);

      expect(result).toEqual({
        sub: userId,
        roles: [Role.CUSTOMER],
        type,
        iss: config.issuer,
        aud: config.audience,
        iat: now,
        exp: now + 60,
      });
    });

    it('preserves multiple roles', async () => {
      const token = await signToken({
        roles: [Role.CUSTOMER, Role.DRIVER],
      });

      const result = await verifyToken(token);

      expect(result.roles).toEqual([
        Role.CUSTOMER,
        Role.DRIVER,
      ]);
    });

    it('accepts an empty roles array', async () => {
      const token = await signToken({
        roles: [],
      });

      const result = await verifyToken(token);

      expect(result.roles).toEqual([]);
    });

    it('defaults missing roles to an empty array', async () => {
      const token = await signToken({
        roles: undefined,
      });

      const result = await verifyToken(token);

      expect(result.roles).toEqual([]);
    });

    it('rejects an expired token', async () => {
      const now = Math.floor(Date.now() / 1000);

      const token = await signToken({
        iat: now - 120,
        exp: now - 60,
      });

      await expect(
        verifyToken(token),
      ).rejects.toMatchObject({
        code: 'ERR_JWT_EXPIRED',
      });
    });

    it('rejects a token whose expiration is exactly now', async () => {
      const now = Math.floor(Date.now() / 1000);

      const token = await signToken({
        iat: now - 60,
        exp: now,
      });

      await expect(
        verifyToken(token),
      ).rejects.toMatchObject({
        code: 'ERR_JWT_EXPIRED',
      });
    });

    it('rejects a token that is not active yet', async () => {
      const now = Math.floor(Date.now() / 1000);

      const token = await signToken({
        nbf: now + 30,
        exp: now + 120,
      });

      await expect(
        verifyToken(token),
      ).rejects.toMatchObject({
        code: 'ERR_JWT_CLAIM_VALIDATION_FAILED',
        claim: 'nbf',
      });
    });

    it('rejects a token signed with another secret', async () => {
      const token = await signToken(
        {},
        'different-verifier-test-secret-0123456789',
      );

      await expect(
        verifyToken(token),
      ).rejects.toMatchObject({
        code: 'ERR_JWS_SIGNATURE_VERIFICATION_FAILED',
      });
    });

    it('rejects a different issuer', async () => {
      const token = await signToken({
        iss: 'another-api',
      });

      await expect(
        verifyToken(token),
      ).rejects.toMatchObject({
        code: 'ERR_JWT_CLAIM_VALIDATION_FAILED',
        claim: 'iss',
      });
    });

    it('rejects a missing issuer', async () => {
      const token = await signToken({
        iss: undefined,
      });

      await expect(
        verifyToken(token),
      ).rejects.toMatchObject({
        code: 'ERR_JWT_CLAIM_VALIDATION_FAILED',
        claim: 'iss',
      });
    });

    it('rejects a different audience', async () => {
      const token = await signToken({
        aud: 'another-client',
      });

      await expect(
        verifyToken(token),
      ).rejects.toMatchObject({
        code: 'ERR_JWT_CLAIM_VALIDATION_FAILED',
        claim: 'aud',
      });
    });

    it('rejects a missing audience', async () => {
      const token = await signToken({
        aud: undefined,
      });

      await expect(
        verifyToken(token),
      ).rejects.toMatchObject({
        code: 'ERR_JWT_CLAIM_VALIDATION_FAILED',
        claim: 'aud',
      });
    });

    it('rejects a missing subject', async () => {
      const token = await signToken({
        sub: undefined,
      });

      await expect(
        verifyToken(token),
      ).rejects.toBeInstanceOf(JWTSubjectMissingError);
    });

    it('rejects an empty subject', async () => {
      const token = await signToken({
        sub: '',
      });

      await expect(
        verifyToken(token),
      ).rejects.toBeInstanceOf(JWTSubjectMissingError);
    });

    it('rejects a missing token type', async () => {
      const token = await signToken({
        type: undefined,
      });

      await expect(
        verifyToken(token),
      ).rejects.toBeInstanceOf(JWTInvalidTokenTypeError);
    });

    it('rejects an unsupported token type', async () => {
      const token = await signToken({
        type: 'UNKNOWN',
      });

      await expect(
        verifyToken(token),
      ).rejects.toBeInstanceOf(JWTInvalidTokenTypeError);
    });

    it('rejects the opposite token type', async () => {
      const oppositeType =
        type === TokenType.ACCESS
          ? TokenType.REFRESH
          : TokenType.ACCESS;

      // Use the expected secret so this checks type validation.
      const token = await signToken({
        type: oppositeType,
      });

      await expect(
        verifyToken(token),
      ).rejects.toBeInstanceOf(JWTInvalidTokenTypeError);
    });

    it('rejects roles supplied as a string', async () => {
      const token = await signToken({
        roles: Role.CUSTOMER,
      });

      // Matches the error currently thrown by your verifier.
      await expect(
        verifyToken(token),
      ).rejects.toBeInstanceOf(JWTInvalidTokenTypeError);
    });

    it('rejects roles containing non-string values', async () => {
      const token = await signToken({
        roles: [Role.CUSTOMER, 123],
      });

      await expect(
        verifyToken(token),
      ).rejects.toBeInstanceOf(JWTInvalidTokenTypeError);
    });

    it('rejects malformed token text', async () => {
      await expect(
        verifyToken('not-a-jwt'),
      ).rejects.toThrow();
    });

    it('rejects an empty token', async () => {
      await expect(
        verifyToken(''),
      ).rejects.toThrow();
    });
  },
);