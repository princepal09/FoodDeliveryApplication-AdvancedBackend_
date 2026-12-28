import { Role } from '../../domain/enums/role.enum.js';
import { USER_STATUS } from '../../domain/enums/user-status.enum.js';

export interface getCurrentUserResult {
  id: string;
  email: string;
  roles: Role[];
  status: USER_STATUS;
  emailVerified: boolean;
  createdAt: Date;
  updatedAt: Date;
}
