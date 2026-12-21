export const IdentityTokens = {
  UserRepository: Symbol.for('Identity.UserRepository'),

  RefreshSessionRepository: Symbol.for('Identity.RefreshSessionRepository'),

  PasswordHasher: Symbol.for('Identity.PasswordHasher'),

  JwtService: Symbol.for('Identity.JwtService')
} as const;
