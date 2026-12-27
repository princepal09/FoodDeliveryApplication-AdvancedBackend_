import { TokenPayload } from './index.js';

export interface IJwtService {
  signAccessToken(tokenPayload: TokenPayload): Promise<string>;

  signRefreshToken(tokenPayload: TokenPayload): Promise<string>;

  verifyAccessToken(accessToken: string): Promise<TokenPayload>;

  verifyRefreshToken(refreshToken: string): Promise<TokenPayload>;
}
