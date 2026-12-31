import { container } from 'tsyringe';
import { InfrastructureTokens } from '../tokens/infrastructure.tokens.js';
import { prisma } from '../../database/prisma.js';
import redis from '../../../app/config/redis.js';
import { RedisService } from '../../cache/redis.service.js';
import { CacheService } from '../../cache/cache.service.js';
import { DatabaseService } from '../../database/database.service.js';
import { HealthService } from '../../observability/health.service.js';
import { ApiService } from '../../../app/health/health.service.js';
import { LoggerService } from '../../observability/logger/logger.service.js';
import { pinoLogger } from '../../observability/logger/pino.js';
import { LoggerFactory } from '../../observability/logger/logger-factory.js';
import { HttpLogger } from '../../observability/logger/http.logger.js';
import { RequestContextService } from '../../observability/request-context/request-context.service.js';
import { RequestContextMiddleware } from '../../observability/request-context/request-context.middleware.js';
import { ErrorHandlerMiddleware } from '../../../app/middleware/error-handle.middleware.js';
import { env } from '../../../app/config/env.config.js';
import { SmtpService } from '../../email/smtp.email.service.js';
import { EmailJobProcessor } from '../../queue/jobs/email.job.processor.js';
import { RateLimitService } from '../../security/rate-limit.service.js';

export const registerInfrastructure = (): void => {
  container.registerInstance(InfrastructureTokens.Configuration, env);

  container.registerInstance(InfrastructureTokens.PinoLogger, pinoLogger);

  container.register(InfrastructureTokens.Logger, LoggerService);

  container.registerSingleton(LoggerFactory);

  container.registerSingleton(HttpLogger);

  container.registerInstance(InfrastructureTokens.PrismaClient, prisma);

  container.registerInstance(InfrastructureTokens.RedisClient, redis);

  container.register(InfrastructureTokens.DatabaseService, {
    useClass: DatabaseService,
  });
  container.register(InfrastructureTokens.RedisService, {
    useClass: RedisService,
  });
  container.register(InfrastructureTokens.CacheService, {
    useClass: CacheService,
  });

  container.register(InfrastructureTokens.HealthService, {
    useClass: HealthService,
  });
  container.register(InfrastructureTokens.ApiService, {
    useClass: ApiService,
  });

  container.registerSingleton(InfrastructureTokens.RequestContextService, RequestContextService);

  container.registerSingleton(RequestContextMiddleware, RequestContextMiddleware);

  container.registerSingleton(InfrastructureTokens.RateLimitService, RateLimitService)

  container.registerSingleton(ErrorHandlerMiddleware);

  container.register(InfrastructureTokens.EmailService, {
    useClass: SmtpService
  })
  container.register(InfrastructureTokens.EmailJobProcessor,{
    useClass: EmailJobProcessor
  })
};
