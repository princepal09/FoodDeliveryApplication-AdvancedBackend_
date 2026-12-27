import { getCurrentUserResult } from '../dto/get-current-users.result.dto.js';

export interface GetCurrentUserUseCase {
  execute(userId: string): Promise<getCurrentUserResult>;
}
