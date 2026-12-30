import { NextFunction, Request, Response } from 'express';
import { catchAsync } from '../../../../shared/utils/CatchAsync.js';
import { inject, injectable } from 'tsyringe';
import { IdentityTokens } from '../../infrastructure/tokens/identity.token.js';
import type { ResetPasswordUseCase } from '../../application/use-cases/reset-password.use.case.js';
import { sendResponse } from '../../../../shared/utils/AppResponse.js';

@injectable()
export class ResetPasswordController {
  constructor(
    @inject(IdentityTokens.ResetPasswordUseCase)
    private readonly resetPasswordUseCase: ResetPasswordUseCase,
  ) {}

  handle = catchAsync(async (req: Request, res: Response, next: NextFunction) => {
    const token = req.params.token as string;
    const password = req.body.password;

    await this.resetPasswordUseCase.execute({ token, password });

    sendResponse(res, 200, {
      success: true,
      message: 'Password Reset Successfully',
    });
  });
}
