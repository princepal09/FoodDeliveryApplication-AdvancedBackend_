import type { LoginUserInput, LoginUserResult } from '../dto/index.js';

export interface LoginUserUseCase {
  execute(input: LoginUserInput): Promise<LoginUserResult>;
}
