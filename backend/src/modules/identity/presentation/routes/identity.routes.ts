import express from 'express';
import { container } from 'tsyringe';
import { RegisterUserController } from '../controllers/register-user.controller.js';
import { validate } from '../../../../shared/validation/validate.js';
import { registerUserSchema } from '../../validators/register-user.validator.js';
import { loginUserSchema } from '../../validators/login-user.validator.js';
import { LoginUserController } from '../controllers/login-user.controller.js';

const router = express.Router();

const registerUserController = container.resolve(RegisterUserController);
const loginUserController = container.resolve(LoginUserController);

router.post(
  '/register',
  validate({
    body: registerUserSchema,
  }),
  registerUserController.handle.bind(registerUserController),
);

router.post(
  '/login',
  validate({ body: loginUserSchema }),
  loginUserController.handle.bind(loginUserController),
);

export default router;
