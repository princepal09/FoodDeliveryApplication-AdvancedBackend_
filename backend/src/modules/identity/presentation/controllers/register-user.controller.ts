import { inject, injectable } from 'tsyringe';
import { IdentityTokens } from '../../infrastructure/tokens/identity.token.js';
import type { RegisterUserUseCase } from '../../application/use-cases/register-user.use-case.js';
import { Request, Response } from 'express';
import { catchAsync } from '../../../../shared/utils/CatchAsync.js';
import { sendResponse } from '../../../../shared/utils/AppResponse.js';
import { setRefreshSessionCookie } from '../../../../shared/utils/Cookie.js';

@injectable()
export class RegisterUserController {
  constructor(
    @inject(IdentityTokens.RegisterUserUseCase)
    private readonly registerUserUseCase: RegisterUserUseCase,
  ) {}

  handle = catchAsync(async (req: Request, res: Response) => {
    const result = await this.registerUserUseCase.execute(req.body);
    setRefreshSessionCookie(res, result.refreshToken);
    sendResponse(res, 201, {
      success: true,
      message: 'User Registered Successfully',
      data: result,
    });
  });
}
