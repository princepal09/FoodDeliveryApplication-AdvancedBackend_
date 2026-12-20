import bcrypt from 'bcrypt';
import { IPasswordHasher } from '../../domain/services/index.js';
import { PasswordHash } from '../../domain/value-objects/password-hash.vo.js';
import { env } from '../../../../app/config/env.config.js';

export class BcryptPasswordHasher implements IPasswordHasher {
  async hashPassword(password: string): Promise<PasswordHash> {
    const hash = await bcrypt.hash(password, env.SALT_ROUNDS);
    return PasswordHash.create(hash);
  }

  async comparePassword(password: string, passwordHash: PasswordHash): Promise<boolean> {
    return await bcrypt.compare(password, passwordHash.getValue());
  }
}
