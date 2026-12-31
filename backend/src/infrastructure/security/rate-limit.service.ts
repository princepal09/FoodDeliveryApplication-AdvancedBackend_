import { inject, injectable } from 'tsyringe';
import { RedisStore, type RedisReply } from 'rate-limit-redis';
import { InfrastructureTokens } from '../container/index.js';
import {Redis} from 'ioredis';
import { IRateLimitPolicy } from '../../shared/types/RateLimitPolicy.interface.js';
import rateLimit, { type RateLimitRequestHandler } from 'express-rate-limit';
import { env } from '../../app/config/env.config.js';

@injectable()
export class RateLimitService {
  constructor(
    @inject(InfrastructureTokens.RedisClient)
    private readonly redis: Redis,
  ) {}

  createLimiter(
    policy: IRateLimitPolicy,
    prefix: string,
  ): RateLimitRequestHandler {
    const redisStore = new RedisStore({
      sendCommand: (command: string, ...args: string[]) =>
        this.redis.call(command, ...args) as Promise<RedisReply>,
      prefix: `${prefix}:`,
    });

    return rateLimit({
      windowMs: policy.windowMs,
      max: policy.max,
      standardHeaders: true,
      legacyHeaders: false,
      store: redisStore,
      skipSuccessfulRequests: env.NODE_ENV === "development" ? false : true,
      identifier: prefix,
      message: {
        success: false,
        error: {
          code: 'RATE_LIMIT_EXCEEDED',
          message: 'Too many requests. Please try again later.',
        },
      },
    });
  }
}
