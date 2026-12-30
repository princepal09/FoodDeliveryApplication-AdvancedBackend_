import { ResetPasswordEntity } from '../entities/reset-password.entity.js';

export interface IPassswordResetRepository {
  create(resetPassword: ResetPasswordEntity): Promise<ResetPasswordEntity>;
}
