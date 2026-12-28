import { LogoutUserInput } from "../dto/logout-user.dto.js";
import { LogoutUserResult } from "../dto/logout-user.result.dto.js";

export interface LogoutUserUseCase {
  execute(input: LogoutUserInput): Promise<LogoutUserResult>;
}
