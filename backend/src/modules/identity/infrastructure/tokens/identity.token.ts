
export const IdentityTokens = {
  UserRepository: Symbol.for('Identity.UserRepository'),
  
  VerifyEmailRepository: Symbol.for('Identity.VerifyEmailRepository'),

  RefreshSessionRepository: Symbol.for('Identity.RefreshSessionRepository'),
  
  PasswordResetRepository: Symbol.for('Identity.PasswordResetRepository'),

  PasswordHasher: Symbol.for('Identity.PasswordHasher'),

  JwtService: Symbol.for('Identity.JwtService'),

  TokenHasher: Symbol.for('Identity.TokenHasher'),

  Transaction: Symbol.for('Identity.Transaction'),

  RegisterUserUseCase: Symbol.for('Identity.RegisterUserUseCase'),

  AuthorizationService: Symbol.for('Identity.AuthorizationService'),

  EmailJobQueue: Symbol.for("Identity.EmailJobQueue"),

  LoginUserUseCase: Symbol.for('Identity.LoginUserUseCase'),

  RefreshTokenUseCase: Symbol.for('Identity.RefreshTokenUseCase'),

  GetCurrentUserUseCase: Symbol.for('Identity.GetCurrentUserUseCase'),

  LogoutUserUseCase: Symbol.for('Identity.LogoutUserUseCase'),

  ChangePasswordUseCase: Symbol.for('Identity.ChangePasswordUseCase'),

  VerifyEmailUseCase: Symbol.for('Identity.VerifyEmailUseCase'),
  
  ForgotPasswordUseCase: Symbol.for('Identity.ForgotPasswordUseCase'),
  
  ResetPasswordUseCase: Symbol.for('Identity.ResetPasswordUseCase'),
} as const;
