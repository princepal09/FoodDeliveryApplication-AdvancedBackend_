import { inject, injectable } from 'tsyringe';
import { IdentityTokens } from '../../infrastructure/tokens/identity.token.js';
import type { GetCurrentUserUseCase } from '../../application/use-cases/get-current-user.use.case.js';
import { catchAsync } from '../../../../shared/utils/CatchAsync.js';
import { Request, Response } from 'express';
import { sendResponse } from '../../../../shared/utils/AppResponse.js';

@injectable()
export class GetCurrentUserController {
  constructor(
    @inject(IdentityTokens.GetCurrentUserUseCase)
    private readonly getCurrentUserUseCase: GetCurrentUserUseCase,
  ) {}

  handle = catchAsync(async (req: Request, res: Response) => {
    const userId = req.user?.id as string;
    const result = await this.getCurrentUserUseCase.execute(userId);

    sendResponse(res, 200, {
      success: true,
      message: 'Current user fetched successfully',
      data: result,
    });
  });
}
