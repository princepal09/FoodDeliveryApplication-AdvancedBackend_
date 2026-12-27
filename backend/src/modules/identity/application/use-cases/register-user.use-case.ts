import type { RegisterUserInput, RegisterUserResult } from '../dto/index.js';

export interface RegisterUserUseCase {
  execute(input: RegisterUserInput): Promise<RegisterUserResult>;
}
