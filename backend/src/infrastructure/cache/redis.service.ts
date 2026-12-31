import { InfrastructureTokens } from '../container/index.js';
import { injectable, inject } from 'tsyringe';
import type { Redis } from 'ioredis';
import type { ILogger } from '../../shared/logger/logger.interface.js';

@injectable()
export class RedisService {
  constructor(
    @inject(InfrastructureTokens.RedisClient) private readonly redis: Redis,
    @inject(InfrastructureTokens.Logger) private readonly logger: ILogger,
  ) {}
  connectRedis = async (): Promise<void> => {
    try {
      this.logger.info('Connecting to redis...');

      // Connect explicitly only if the lazy client hasn't started.
      if (this.redis.status === 'wait') {
        await this.redis.connect();
      }

      // Confirm Redis responds, including when connection
      // was already started by another component.
      await this.redis.ping();

      this.logger.info('Connected to redis successfully');
    } catch (error: unknown) {
      this.logger.fatal('Failed to connect to Redis', error);
      throw error;
    }
  };
  disconnectRedis = async (): Promise<void> => {
    try {
      this.logger.info('Disconnecting from redis...');
      await this.redis.quit();
      this.logger.info('Redis disconnected successfully.');
    } catch (error: any) {
      this.logger.fatal('Failed to disconnect redis gracefully', error);
      throw error;
    }
  };

  checkRedisHealth = async () => {
    try {
      const start = process.hrtime.bigint();

      await this.redis.ping();

      const latency = Number(process.hrtime.bigint() - start) / 1_000_000;

      return {
        status: 'healthy',
        latency,
      };
    } catch (error: any) {
      this.logger.fatal('Failed to disconnect redis gracefully', error);
      throw error;
    }
  };
}
