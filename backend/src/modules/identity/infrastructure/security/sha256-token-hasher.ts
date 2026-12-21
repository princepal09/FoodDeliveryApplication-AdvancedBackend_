import { createHash } from 'node:crypto';
import { injectable } from 'tsyringe';
import { ITokenHasher } from '../../domain/services/token-hasher.js';

@injectable()
export class Sha256TokenHasher implements ITokenHasher {
  hash(token: string): string {
    return createHash('sha256').update(token, 'utf-8').digest('hex');
  }
}
