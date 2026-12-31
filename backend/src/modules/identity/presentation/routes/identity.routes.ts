import express from 'express';
import { container } from 'tsyringe';
import { RegisterUserController } from '../controllers/register-user.controller.js';
import { validate } from '../../../../shared/validation/validate.js';
import { registerUserSchema } from '../../validators/register-user.validator.js';
import { loginUserSchema } from '../../validators/login-user.validator.js';
import { LoginUserController } from '../controllers/login-user.controller.js';
import { AuthenticationMiddleware } from '../../../../app/middleware/authentication.middleware.js';
import { GetCurrentUserController } from '../controllers/get-current-user.controller.js';
import { RefreshTokenController } from '../controllers/refresh-token..controller.js';
import { LogoutController } from '../controllers/logout-user.controller.js';
import { ChangePasswordController } from '../controllers/change-password.controller.js';
import { changePasswordSchema } from '../../validators/chaange-password.validator.js';
import { verifyEmailSchema } from '../../validators/verify-email.validator.js';
import { VerifyEmailController } from '../controllers/verify-email.controller.js';
import { forgotPasswordSchema } from '../../validators/forgot-password.validator.js';
import { ForgotPasswordController } from '../controllers/forgot-password.controller.js';
import {
  resetPasswordBodySchema,
  resetPasswordParamsSchema,
} from '../../validators/reset-password.validator.js';
import { ResetPasswordController } from '../controllers/reset-password.controller.js';
import { IdentityRateLimitMiddleware } from '../middleware/identity-rate-limit.middleware.js';

const router = express.Router();

const registerUserController = container.resolve(RegisterUserController);
const loginUserController = container.resolve(LoginUserController);
const authenticationMiddleware = container.resolve(AuthenticationMiddleware);
const getCurrentUserController = container.resolve(GetCurrentUserController);
const refreshTokenController = container.resolve(RefreshTokenController);
const logoutController = container.resolve(LogoutController);
const changePasswordController = container.resolve(ChangePasswordController);
const verifyPasswordController = container.resolve(VerifyEmailController);
const forgotPasswordController = container.resolve(ForgotPasswordController);
const resetPasswordController = container.resolve(ResetPasswordController);
const identityRateLimitMiddleware = container.resolve(IdentityRateLimitMiddleware);

router.post(
  '/register',
  identityRateLimitMiddleware.register,
  validate({
    body: registerUserSchema,
  }),
  registerUserController.handle.bind(registerUserController),
);

router.post(
  '/login',
  identityRateLimitMiddleware.login,
  validate({ body: loginUserSchema }),
  loginUserController.handle.bind(loginUserController),
);

router.get(
  '/me',
  authenticationMiddleware.authenticate,
  getCurrentUserController.handle.bind(getCurrentUserController),
);

router.post(
  '/refresh',
  identityRateLimitMiddleware.refreshToken,
  refreshTokenController.handle.bind(refreshTokenController),
);

router.post(
  '/logout',
  authenticationMiddleware.authenticate,
  logoutController.handle.bind(logoutController),
);

router.patch(
  '/change-password',
  authenticationMiddleware.authenticate,
  validate({
    body: changePasswordSchema,
  }),
  changePasswordController.handle.bind(changePasswordController),
);

router.get(
  '/verify-email/:token',
  identityRateLimitMiddleware.verifyEmail,
  authenticationMiddleware.authenticate,
  validate({
    params: verifyEmailSchema,
  }),
  verifyPasswordController.handle.bind(verifyPasswordController),
);

router.post(
  '/forgot-password',
  identityRateLimitMiddleware.forgotPassword,
  validate({
    body: forgotPasswordSchema,
  }),
  forgotPasswordController.handle.bind(forgotPasswordSchema),
);

router.put(
  '/reset-password/:token',
  identityRateLimitMiddleware.resetPassword,
  validate({
    params: resetPasswordParamsSchema,
    body: resetPasswordBodySchema,
  }),
  resetPasswordController.handle.bind(resetPasswordController),
);

export default router;
