import { Injectable, Logger, ServiceUnavailableException } from '@nestjs/common';
import { DataSource } from 'typeorm';

import { ERROR_MESSAGES } from '@commons/constants';
import type { HealthResponse } from '@commons/interfaces';
import { RedisClient } from '@infrastructures/redis/redis.client.js';

@Injectable()
export class HealthService {
  private readonly logger = new Logger(HealthService.name);

  constructor(
    private readonly dataSource: DataSource,
    private readonly redisClient: RedisClient,
  ) {}

  getLiveness(): HealthResponse {
    return { status: 'ok' };
  }

  async getReadiness(): Promise<HealthResponse> {
    await this.check(() => this.dataSource.query('SELECT 1'), ERROR_MESSAGES.DATABASE_UNREACHABLE);
    await this.check(() => this.redisClient.ping(), ERROR_MESSAGES.REDIS_UNREACHABLE);

    return { status: 'ok' };
  }

  private async check(request: () => Promise<unknown>, errorMessage: string): Promise<void> {
    try {
      await request();
    } catch (error) {
      this.logger.error(errorMessage, error);

      throw new ServiceUnavailableException(errorMessage);
    }
  }
}
