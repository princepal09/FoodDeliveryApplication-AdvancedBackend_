import express from "express"
import { container } from "tsyringe"
import { RegisterUserController } from "../controllers/register-user.controller.js"
import { validate } from "../../../../shared/validation/validate.js";
import { registerUserSchema } from "../../validators/register-user.validator.js";

const router = express.Router()


const registerUserController = container.resolve(RegisterUserController);

router.post("/register", validate({
  body: registerUserSchema
}),
  registerUserController.handle.bind(registerUserController)
)

export default router;