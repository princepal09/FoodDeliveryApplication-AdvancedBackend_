import { inject, injectable } from 'tsyringe';
import { registerQueryLogger } from './query-logger.js';
import { PrismaClient } from '../../../generated/prisma/client.js';
import { InfrastructureTokens } from '../container/index.js';
import type { ILogger } from '../../shared/logger/logger.interface.js';
import { LoggerFactory } from '../observability/logger/logger-factory.js';

@injectable()
export class DatabaseService {
  constructor(
    @inject(InfrastructureTokens.PrismaClient) private readonly prisma: PrismaClient,
    @inject(InfrastructureTokens.Logger) private readonly logger: ILogger,

    loggerFactory: LoggerFactory,
  ) {
    this.logger = loggerFactory.create({
      component: 'Database Service',
      module: 'Infrastructure',
    });
  }
  public connectDatabase = async (): Promise<void> => {
    try {
      this.logger.info('Connecting to Database...', {
        event: 'DATABASE_CONNECTED',
        component: 'Database',
        operation: 'Connect',
      });

      registerQueryLogger();

      await this.prisma.$connect();

      this.logger.info('Database connected successfully');
    } catch (error: any) {
      this.logger.fatal('Failed to connect to Database.', error);

      throw error;
    }
  };

  public disconnectDatabase = async (): Promise<void> => {
    try {
      this.logger.info('Disconnecting from Database...', {
        event: 'DATABASE_DICONNECTED',
        component: 'Database',
        operation: 'Diconnect',
      });

      await this.prisma.$disconnect();

      this.logger.info('Database disconnected successfully.');
    } catch (error: any) {
      this.logger.error('Failed to disconnect from Database.', error);

      throw error;
    }
  };

  public checkDatabaseHealth = async () => {
    try {
      const start = process.hrtime.bigint();

      await this.prisma.$queryRaw`SELECT 1`;

      const latency = Number(process.hrtime.bigint() - start) / 1_000_000;
      return {
        status: 'healthy',
        latency,
      };
    } catch (error) {
      return {
        status: 'unhealthy',
      };
    }
  };

  public getClient = (): PrismaClient => {
    return this.prisma;
  };
}
