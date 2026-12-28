import { inject, injectable } from 'tsyringe';
import { IdentityTokens } from '../../infrastructure/tokens/identity.token.js';
import { catchAsync } from '../../../../shared/utils/CatchAsync.js';
import { Request, Response } from 'express';
import { sendResponse } from '../../../../shared/utils/AppResponse.js';
import type { RefreshTokenUseCase } from '../../application/use-cases/refresh-token.use.case.js';
import { clearCookies, setRefreshSessionCookie } from '../../../../shared/utils/Cookie.js';
import { AppError } from '../../../../shared/errors/AppError.js';

@injectable()
export class RefreshTokenController {
  constructor(
    @inject(IdentityTokens.RefreshTokenUseCase)
    private readonly refreshTokenUseCase: RefreshTokenUseCase,
  ) {}

  handle = catchAsync(async (req: Request, res: Response) => {
    const refreshToken = req.cookies?.refreshToken;

    if (!refreshToken) {
      clearCookies(res, 'refreshToken');
      throw new AppError('Refresh Token not found', 404, 'REFRESH_TOKEN_NOT_FOUND');
    }

    const result = await this.refreshTokenUseCase.execute({ refreshToken });

    setRefreshSessionCookie(res, result.refreshToken);

    sendResponse(res, 200, {
      success: true,
      message: 'Token Refreshed Successfully',
      data: result,
    });
  });
}
