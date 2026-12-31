import { Redis } from 'ioredis';
import { env } from './env.config.js';

export const redisConnection = {
  host: env.REDIS_HOST,
  port: env.REDIS_PORT,
  maxRetriesPerRequest: null,
};

export const redis = new Redis({
  ...redisConnection,
  lazyConnect: true,
  enableReadyCheck: true,
});

export default redis;
