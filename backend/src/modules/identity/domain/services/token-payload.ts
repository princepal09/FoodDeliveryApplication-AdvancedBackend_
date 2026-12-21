import { Role } from '../enums/role.enum.js';
import { TokenType } from '../enums/token-type.enum.js';

export interface TokenPayload {
  sub: string;
  roles: Role[];
  type: TokenType;
  iss?: string;
  aud?: string;
  iat?: number;
  exp?: number;
}
