import { randomUUID } from 'node:crypto';
import {
  afterEach,
  beforeEach,
  describe,
  expect,
  it,
  vi,
} from 'vitest';
import { jwtVerify } from 'jose';

import { JwtTokenFactory } from '../../../src/modules/identity/infrastructure/security/jwt/jwt.token-factory.js';
import type { JwtConfig } from '../../../src/modules/identity/infrastructure/security/jwt/jwt.types.js';
import type { TokenPayload } from '../../../src/modules/identity/domain/services/token-payload.js';
import { TokenType } from '../../../src/modules/identity/domain/enums/token-type.enum.js';
import { Role } from '../../../src/modules/identity/domain/enums/role.enum.js';

const config: JwtConfig = {
  accessTokenSecret:
    'factory-test-access-secret-0123456789abcdef',
  refreshTokenSecret:
    'factory-test-refresh-secret-0123456789abcdef',
  issuer: 'factory-test-api',
  audience: 'factory-test-client',
  accessTokenExpiresIn: 900,
  refreshTokenExpiresIn: 604800,
};

const tokenCases = [
  {
    name: 'access',
    type: TokenType.ACCESS,
    secret: config.accessTokenSecret,
    lifetime: config.accessTokenExpiresIn,
  },
  {
    name: 'refresh',
    type: TokenType.REFRESH,
    secret: config.refreshTokenSecret,
    lifetime: config.refreshTokenExpiresIn,
  },
];

describe.each(tokenCases)(
  'JwtTokenFactory — $name tokens',
  ({ type, secret, lifetime }) => {
    let factory: JwtTokenFactory;
    let payload: TokenPayload;

    function createToken(
      input: TokenPayload = payload,
    ): Promise<string> {
      return type === TokenType.ACCESS
        ? factory.createAccessToken(input)
        : factory.createRefreshToken(input);
    }

    function verifyToken(token: string) {
      return jwtVerify(
        token,
        new TextEncoder().encode(secret),
        {
          issuer: config.issuer,
          audience: config.audience,
          algorithms: ['HS256'],
        },
      );
    }

    beforeEach(() => {
      vi.useFakeTimers({
        toFake: ['Date'],
      });

      vi.setSystemTime(
        new Date('2026-01-01T12:00:00.000Z'),
      );

      factory = new JwtTokenFactory(config);

      payload = {
        sub: randomUUID(),
        roles: [Role.CUSTOMER],
        type,
      };
    });

    afterEach(() => {
      vi.useRealTimers();
    });

    it('creates a signed token with the expected header', async () => {
      const token = await createToken();

      expect(typeof token).toBe('string');
      expect(token.split('.')).toHaveLength(3);

      // Verifies the signature with this token type's secret.
      const result = await verifyToken(token);

      expect(result.protectedHeader).toMatchObject({
        alg: 'HS256',
        typ: 'JWT',
      });
    });

    it('includes the subject, roles, type, issuer and audience', async () => {
      const token = await createToken();

      const result = await verifyToken(token);

      expect(result.payload).toMatchObject({
        sub: payload.sub,
        roles: [Role.CUSTOMER],
        type,
        iss: config.issuer,
        aud: config.audience,
      });
    });

    it('uses the configured expiration time', async () => {
      const token = await createToken();

      const result = await verifyToken(token);
      const now = Math.floor(Date.now() / 1000);

      expect(result.payload.iat).toBe(now);
      expect(result.payload.exp).toBe(now + lifetime);
    });

    it('creates a unique token ID for each token', async () => {
      const firstToken = await createToken();
      const secondToken = await createToken();

      const first = await verifyToken(firstToken);
      const second = await verifyToken(secondToken);

      expect(first.payload.jti).toEqual(expect.any(String));
      expect(second.payload.jti).toEqual(expect.any(String));

      expect(first.payload.jti).not.toBe(
        second.payload.jti,
      );

      expect(firstToken).not.toBe(secondToken);
    });

    it('preserves multiple roles', async () => {
      const token = await createToken({
        ...payload,
        roles: [Role.CUSTOMER, Role.DRIVER],
      });

      const result = await verifyToken(token);

      expect(result.payload.roles).toEqual([
        Role.CUSTOMER,
        Role.DRIVER,
      ]);
    });

    it('supports an empty roles array', async () => {
      const token = await createToken({
        ...payload,
        roles: [],
      });

      const result = await verifyToken(token);

      expect(result.payload.roles).toEqual([]);
    });

    it('sets the token type according to the factory method', async () => {
      const oppositeType =
        type === TokenType.ACCESS
          ? TokenType.REFRESH
          : TokenType.ACCESS;

      const token = await createToken({
        ...payload,
        type: oppositeType,
      });

      const result = await verifyToken(token);

      // createAccessToken always produces ACCESS.
      // createRefreshToken always produces REFRESH.
      expect(result.payload.type).toBe(type);
    });

    it('does not modify the supplied payload', async () => {
      const original = {
        ...payload,
        roles: [...payload.roles],
      };

      await createToken();

      expect(payload).toEqual(original);
    });
  },
);