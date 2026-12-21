import { DomainError } from './domain.error.js';

export class JWTInvalidTokenTypeError extends DomainError {
  constructor() {
    super('Invalid Jwt Token type');
  }
}
