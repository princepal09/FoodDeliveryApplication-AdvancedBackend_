import { inject, injectable } from 'tsyringe';
import { IdentityTokens } from '../../infrastructure/tokens/identity.token.js';
import { Request, Response } from 'express';
import { catchAsync } from '../../../../shared/utils/CatchAsync.js';
import { sendResponse } from '../../../../shared/utils/AppResponse.js';
import type { LoginUserUseCase } from '../../application/use-cases/login-user.use-case.js';
import { setRefreshSessionCookie } from '../../../../shared/utils/Cookie.js';

@injectable()
export class LoginUserController {
  constructor(
    @inject(IdentityTokens.LoginUserUseCase)
    private readonly loginUserUseCase: LoginUserUseCase,
  ) {}

  handle = catchAsync(async (req: Request, res: Response) => {
    const result = await this.loginUserUseCase.execute(req.body);
    setRefreshSessionCookie(res, result.refreshToken);
    sendResponse(res, 201, {
      success: true,
      message: 'User Logged in Successfully',
      data: result,
    });
  });
}
