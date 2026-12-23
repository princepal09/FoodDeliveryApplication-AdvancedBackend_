import { EmailAlreadyRegisteredError } from '../../modules/identity/domain/errors/email-alredy-register.error.js';
import { AppError } from './AppError.js';
import { ConflictError } from './ConflictError.js';

import { InternalServerError } from './InternalServerError.js';

export const mapError = (error: Error, isProduction: boolean): AppError => {
  if (error instanceof AppError) {
    return error;
  }

  if (error instanceof EmailAlreadyRegisteredError) {
    return new ConflictError(error.message, "EMAIL_ALREADY_REGISTERED")
  }

  // if (error instanceof AuthenticationError) {
  //   return new AuthenticationError(error.message);
  // }
  return new InternalServerError(isProduction ? 'An unexpected error occurred' : error.message);
};
