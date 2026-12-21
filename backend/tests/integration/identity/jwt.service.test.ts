import 'reflect-metadata';
import { randomUUID } from 'node:crypto';
import {
  afterEach,
  beforeEach,
  describe,
  expect,
  it,
  vi,
} from 'vitest';
import {
  SignJWT,
  jwtVerify,
  type JWTPayload,
} from 'jose';

import { env } from '../../../src/app/config/env.config.js';
import { JwtService } from '../../../src/modules/identity/infrastructure/security/jwt/jwt.service.js';
import { Role } from '../../../src/modules/identity/domain/enums/role.enum.js';
import { TokenType } from '../../../src/modules/identity/domain/enums/token-type.enum.js';
import type { TokenPayload } from '../../../src/modules/identity/domain/services/token-payload.js';
import { JWTSubjectMissingError } from '../../../src/modules/identity/domain/errors/jwt-subject-missing.error.js';
import { JWTInvalidTokenTypeError } from '../../../src/modules/identity/domain/errors/jwt-invalid-token-type.error.js';

const tokenCases = [
  {
    name: 'access',
    type: TokenType.ACCESS,
    secret: env.JWT_ACCESS_SECRET,
    lifetime: env.JWT_ACCESS_EXPIRES_IN,
  },
  {
    name: 'refresh',
    type: TokenType.REFRESH,
    secret: env.JWT_REFRESH_SECRET,
    lifetime: env.JWT_REFRESH_EXPIRES_IN,
  },
];

describe.each(tokenCases)(
  'JwtService — $name tokens',
  ({ type, secret, lifetime }) => {
    let service: JwtService;
    let userId: string;

    function makePayload(): TokenPayload {
      return {
        sub: userId,
        roles: [Role.CUSTOMER],
        type,
      };
    }

    function signWithService(
      payload: TokenPayload,
    ): Promise<string> {
      return type === TokenType.ACCESS
        ? service.signAccessToken(payload)
        : service.signRefreshToken(payload);
    }

    function verifyWithService(
      token: string,
    ): Promise<TokenPayload> {
      return type === TokenType.ACCESS
        ? service.verifyAccessToken(token)
        : service.verifyRefreshToken(token);
    }

    // Creates signed fixtures independently of JwtService.
    async function signFixture(
      claims: JWTPayload = {},
      signingSecret: string = secret,
    ): Promise<string> {
      const now = Math.floor(Date.now() / 1000);

      return new SignJWT({
        sub: userId,
        roles: [Role.CUSTOMER],
        type,
        iss: env.JWT_ISSUER,
        aud: env.JWT_AUDIENCE,
        iat: now,
        exp: now + 60,
        ...claims,
      })
        .setProtectedHeader({
          alg: 'HS256',
          typ: 'JWT',
        })
        .sign(new TextEncoder().encode(signingSecret));
    }

    beforeEach(() => {
      // Freeze only Date so time-based checks are predictable.
      vi.useFakeTimers({
        toFake: ['Date'],
      });

      vi.setSystemTime(
        new Date('2026-01-01T12:00:00.000Z'),
      );

      service = new JwtService();
      userId = randomUUID();
    });

    afterEach(() => {
      vi.useRealTimers();
    });

    describe('signing', () => {
      it('creates a token verifiable by jose', async () => {
        const token = await signWithService(makePayload());

        const result = await jwtVerify(
          token,
          new TextEncoder().encode(secret),
          {
            issuer: env.JWT_ISSUER,
            audience: env.JWT_AUDIENCE,
            algorithms: ['HS256'],
          },
        );

        expect(result.protectedHeader).toMatchObject({
          alg: 'HS256',
          typ: 'JWT',
        });

        expect(result.payload).toMatchObject({
          sub: userId,
          roles: [Role.CUSTOMER],
          type,
          iss: env.JWT_ISSUER,
          aud: env.JWT_AUDIENCE,
        });

        expect(result.payload.jti).toEqual(
          expect.any(String),
        );
      });

      it('uses the configured token lifetime', async () => {
        const token = await signWithService(makePayload());

        const { payload } = await jwtVerify(
          token,
          new TextEncoder().encode(secret),
        );

        const now = Math.floor(Date.now() / 1000);

        expect(payload.iat).toBe(now);
        expect(payload.exp).toBe(now + lifetime);
      });

      it('assigns a different token ID to each token', async () => {
        const first = await signWithService(makePayload());
        const second = await signWithService(makePayload());

        const key = new TextEncoder().encode(secret);

        const firstResult = await jwtVerify(first, key);
        const secondResult = await jwtVerify(second, key);

        expect(firstResult.payload.jti).toEqual(
          expect.any(String),
        );
        expect(secondResult.payload.jti).toEqual(
          expect.any(String),
        );

        expect(firstResult.payload.jti).not.toBe(
          secondResult.payload.jti,
        );
      });
    });

    describe('verification', () => {
      it('verifies a token created by the service', async () => {
        const token = await signWithService(makePayload());

        const result = await verifyWithService(token);

        expect(result.sub).toBe(userId);
        expect(result.roles).toEqual([Role.CUSTOMER]);
        expect(result.type).toBe(type);
      });

      it('verifies a token created directly with jose', async () => {
        const token = await signFixture();

        const result = await verifyWithService(token);

        expect(result.sub).toBe(userId);
        expect(result.roles).toEqual([Role.CUSTOMER]);
        expect(result.type).toBe(type);
      });

      it('returns issuer, audience and timestamps', async () => {
        const token = await signFixture();

        const result = await verifyWithService(token);
        const now = Math.floor(Date.now() / 1000);

        // This issuer assertion exposes the current verifier typo.
        expect(result.iss).toBe(env.JWT_ISSUER);
        expect(result.aud).toBe(env.JWT_AUDIENCE);
        expect(result.iat).toBe(now);
        expect(result.exp).toBe(now + 60);
      });

      it('preserves multiple roles', async () => {
        const token = await signFixture({
          roles: [Role.CUSTOMER, Role.DRIVER],
        });

        const result = await verifyWithService(token);

        expect(result.roles).toEqual([
          Role.CUSTOMER,
          Role.DRIVER,
        ]);
      });

      it('returns an empty roles array when roles are absent', async () => {
        const token = await signFixture({
          roles: undefined,
        });

        const result = await verifyWithService(token);

        expect(result.roles).toEqual([]);
      });

      it('rejects an expired token', async () => {
        const now = Math.floor(Date.now() / 1000);

        const token = await signFixture({
          iat: now - 120,
          exp: now - 60,
        });

        await expect(
          verifyWithService(token),
        ).rejects.toMatchObject({
          code: 'ERR_JWT_EXPIRED',
        });
      });

      it('rejects a token signed with a different secret', async () => {
        const token = await signFixture(
          {},
          `different-test-secret-${randomUUID()}`,
        );

        await expect(
          verifyWithService(token),
        ).rejects.toMatchObject({
          code: 'ERR_JWS_SIGNATURE_VERIFICATION_FAILED',
        });
      });

      it('rejects a different issuer', async () => {
        const token = await signFixture({
          iss: `${env.JWT_ISSUER}-different`,
        });

        await expect(
          verifyWithService(token),
        ).rejects.toMatchObject({
          code: 'ERR_JWT_CLAIM_VALIDATION_FAILED',
          claim: 'iss',
        });
      });

      it('rejects a different audience', async () => {
        const token = await signFixture({
          aud: `${env.JWT_AUDIENCE}-different`,
        });

        await expect(
          verifyWithService(token),
        ).rejects.toMatchObject({
          code: 'ERR_JWT_CLAIM_VALIDATION_FAILED',
          claim: 'aud',
        });
      });

      it('rejects a missing subject', async () => {
        const token = await signFixture({
          sub: undefined,
        });

        await expect(
          verifyWithService(token),
        ).rejects.toBeInstanceOf(JWTSubjectMissingError);
      });

      it('rejects the other token type', async () => {
        // Sign with the expected secret to test the type check itself.
        const token = await signFixture({
          type:
            type === TokenType.ACCESS
              ? TokenType.REFRESH
              : TokenType.ACCESS,
        });

        await expect(
          verifyWithService(token),
        ).rejects.toBeInstanceOf(JWTInvalidTokenTypeError);
      });

      it('rejects roles that are not an array', async () => {
        const token = await signFixture({
          roles: Role.CUSTOMER,
        });

        // This is the error currently thrown by your implementation.
        await expect(
          verifyWithService(token),
        ).rejects.toBeInstanceOf(JWTInvalidTokenTypeError);
      });

      it('rejects non-string role entries', async () => {
        const token = await signFixture({
          roles: [Role.CUSTOMER, 123],
        });

        await expect(
          verifyWithService(token),
        ).rejects.toBeInstanceOf(JWTInvalidTokenTypeError);
      });

      it('rejects malformed token text', async () => {
        await expect(
          verifyWithService('not-a-jwt'),
        ).rejects.toThrow();
      });
    });
  },
);