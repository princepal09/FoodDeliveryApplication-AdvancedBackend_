export const IdentityTokens = {
  UserRepository: Symbol.for('Identity.UserRepository'),

  RefreshSessionRepository: Symbol.for('Identity.RefreshSessionRepository'),

  PasswordHasher: Symbol.for('Identity.PasswordHasher'),

  JwtService: Symbol.for('Identity.JwtService'),

  TokenHasher: Symbol.for('Identity.TokenHasher'),

  Transaction: Symbol.for('Identity.Transaction'),

  RegisterUserUseCase: Symbol.for('Identity.RegisterUserUseCase'),

  AuthorizationService: Symbol.for('Identity.AuthorizationService'),

  LoginUserUseCase: Symbol.for('Identity.LoginUserUseCase'),

  RefreshTokenUseCase: Symbol.for('Identity.RefreshTokenUseCase'),

  GetCurrentUserUseCase: Symbol.for('Identity.GetCurrentUserUseCase'),

  LogoutUserUseCase: Symbol.for('Identity.LogoutUserUseCase'),

  ChangePasswordUseCase: Symbol.for('Identity.ChangePasswordUseCase'),
} as const;
