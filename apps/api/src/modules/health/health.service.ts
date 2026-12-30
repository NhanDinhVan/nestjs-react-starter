import { Injectable, Logger, ServiceUnavailableException } from '@nestjs/common';
import { DataSource } from 'typeorm';

import { ERROR_MESSAGES } from '@commons/constants';
import type { HealthResponse } from '@commons/interfaces';

@Injectable()
export class HealthService {
  private readonly logger = new Logger(HealthService.name);

  constructor(private readonly dataSource: DataSource) {}

  getLiveness(): HealthResponse {
    return { status: 'ok' };
  }

  async getReadiness(): Promise<HealthResponse> {
    try {
      await this.dataSource.query('SELECT 1');
    } catch (error) {
      this.logger.error(ERROR_MESSAGES.DATABASE_UNREACHABLE, error);

      throw new ServiceUnavailableException(ERROR_MESSAGES.DATABASE_UNREACHABLE);
    }

    return { status: 'ok' };
  }
}
