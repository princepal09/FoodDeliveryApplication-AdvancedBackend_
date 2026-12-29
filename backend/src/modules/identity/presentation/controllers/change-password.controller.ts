import { inject, injectable } from 'tsyringe';
import { IdentityTokens } from '../../infrastructure/tokens/identity.token.js';
import { Request, Response } from 'express';
import { catchAsync } from '../../../../shared/utils/CatchAsync.js';
import { sendResponse } from '../../../../shared/utils/AppResponse.js';
import type { ChangePasswordUseCase } from '../../application/use-cases/change-password.use.case..js';

@injectable()
export class ChangePasswordController {
  constructor(
    @inject(IdentityTokens.ChangePasswordUseCase)
    private readonly changePasswordUseCase: ChangePasswordUseCase,
  ) {}

  handle = catchAsync(async (req: Request, res: Response) => {
    const userId = req.user?.id as string;
    const { currentPassword, newPassword } = req.body;

    await this.changePasswordUseCase.execute({
      userId,
      currentPassword,
      newPassword,
    });
    sendResponse(res, 200, {
      success: true,
      message: 'Password Changed Successfully',
    });
  });
}
