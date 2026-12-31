export const InfrastructureTokens = {
  Configuration: Symbol.for('Infrastructure.Configuration'),

  Logger: Symbol.for('Infrastructure.Logger'),

  PrismaClient: Symbol.for('Infrastructure.PrismaClient'),

  DatabaseService: Symbol.for('Infrastructure.DatabaseService'),

  RedisClient: Symbol.for('Infrastructure.RedisClient'),

  RedisService: Symbol.for('Infrastructure.RedisService'),

  CacheService: Symbol.for('Infrastructure.CacheService'),

  HealthService: Symbol.for('Infrastructure.HealthService'),

  RequestContextService: Symbol.for('Infrastructure.RequestContextService'),

  EmailJobProcessor: Symbol.for('Infrastructure.EmailJobProcessor'),

  PinoLogger: Symbol.for('InfrastructureTokens.PinoLogger'),

  ApiService: Symbol.for('Infrastructure.ApiService'),

  EmailService: Symbol.for('Infrastructure.EmailService'),

  RateLimitService: Symbol.for('Infrastructure.RateLimitService'),
} as const;
