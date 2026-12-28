import { inject, injectable } from 'tsyringe';
import { IdentityTokens } from '../../infrastructure/tokens/identity.token.js';
import { Request, Response } from 'express';
import { catchAsync } from '../../../../shared/utils/CatchAsync.js';
import { sendResponse } from '../../../../shared/utils/AppResponse.js';
import type { LogoutUserUseCase } from '../../application/use-cases/logout-user.use.case.js';
import { AppError } from '../../../../shared/errors/AppError.js';
import { clearCookies } from '../../../../shared/utils/Cookie.js';

@injectable()
export class LogoutController {
  constructor(
    @inject(IdentityTokens.LogoutUserUseCase)
    private readonly logoutUserUseCase: LogoutUserUseCase,
  ) {}

  handle = catchAsync(async (req: Request, res: Response) => {
    const refreshToken = req.cookies.refreshToken;

    if (!refreshToken) {
      throw new AppError('Refresh Token is missing', 400, 'REFRESH_TOKEN_MISSING');
    }
    await this.logoutUserUseCase.execute({
      refreshToken,
    });

    clearCookies(res, 'refreshToken');
    sendResponse(res, 200, {
      success: true,
      message: 'User Logged out Successfully',
    });
  });
}
