import { AuthenticationError } from '../../../../shared/errors/AuthenticationError.js';

export class RefreshTokenReuseError extends AuthenticationError {
  constructor() {
    super('Refresh Token reuse detected');
  }
}
