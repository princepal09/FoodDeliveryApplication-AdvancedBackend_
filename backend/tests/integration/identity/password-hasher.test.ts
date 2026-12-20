import bcrypt from 'bcrypt';
import { beforeEach, describe, expect, it} from 'vitest';
import { PasswordHash } from '../../../src/modules/identity/domain/value-objects/password-hash.vo.js';
import { env } from '../../../src/app/config/env.config.js';

import { BcryptPasswordHasher } from '../../../src/modules/identity/infrastructure/security/bcrpyt-password-hasher.js';

describe('BcryptPasswordHasher', () => {
  let hasher: BcryptPasswordHasher;

  const password = 'ExamplePassword123!';

  beforeEach(() => {
    hasher = new BcryptPasswordHasher();
  });

  describe('hashPassword', () => {
    it('returns a PasswordHash containing a bcrypt hash', async () => {
      const result = await hasher.hashPassword(password);

      expect(result).toBeInstanceOf(PasswordHash);
      expect(PasswordHash.isValid(result.getValue())).toBe(true);
      expect(result.getValue()).not.toBe(password);

      // Check interoperability with bcrypt directly.
      await expect(
        bcrypt.compare(password, result.getValue()),
      ).resolves.toBe(true);
    });

    it('uses the configured salt rounds', async () => {
      const result = await hasher.hashPassword(password);

      expect(bcrypt.getRounds(result.getValue())).toBe(env.SALT_ROUNDS);
    });

    it('generates different hashes for the same password', async () => {
      const first = await hasher.hashPassword(password);
      const second = await hasher.hashPassword(password);

      expect(first.getValue()).not.toBe(second.getValue());

      // Both hashes must still match the original password.
      await expect(
        bcrypt.compare(password, first.getValue()),
      ).resolves.toBe(true);

      await expect(
        bcrypt.compare(password, second.getValue()),
      ).resolves.toBe(true);
    });
  });

  describe('comparePassword', () => {
    it('returns true for the correct password', async () => {
      const hash = await hasher.hashPassword(password);

      await expect(
        hasher.comparePassword(password, hash),
      ).resolves.toBe(true);
    });

    it('returns false for an incorrect password', async () => {
      const hash = await hasher.hashPassword(password);

      await expect(
        hasher.comparePassword('WrongPassword123!', hash),
      ).resolves.toBe(false);
    });

    it('returns false when the password case changes', async () => {
      const hash = await hasher.hashPassword(password);

      await expect(
        hasher.comparePassword(password.toLowerCase(), hash),
      ).resolves.toBe(false);
    });

    it('compares a hash restored from its stored string', async () => {
      const original = await hasher.hashPassword(password);

      // Simulate reading a saved password hash from the database.
      const storedString = original.getValue();
      const restoredHash = PasswordHash.create(storedString);

      await expect(
        hasher.comparePassword(password, restoredHash),
      ).resolves.toBe(true);
    });

    it('accepts a bcrypt hash created outside the hasher', async () => {
      const hashString = await bcrypt.hash(password, 4);
      const hash = PasswordHash.create(hashString);

      await expect(
        hasher.comparePassword(password, hash),
      ).resolves.toBe(true);
    });
  });
});