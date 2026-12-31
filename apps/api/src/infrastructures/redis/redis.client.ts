import { Injectable, Logger, type OnApplicationShutdown, type OnModuleInit } from '@nestjs/common';
import { Redis } from 'ioredis';

import { configs } from '@configs';

@Injectable()
export class RedisClient extends Redis implements OnModuleInit, OnApplicationShutdown {
  private readonly logger = new Logger(RedisClient.name);

  constructor() {
    super(configs.REDIS_URL, {
      lazyConnect: true,
      connectTimeout: 5_000,
      commandTimeout: 2_000,

      // While Redis is down, requests fail at once instead of waiting for it.
      enableOfflineQueue: false,
    });

    this.on('error', (error) => this.logger.error(error.message));
  }

  async onModuleInit(): Promise<void> {
    await this.connect();
  }

  onApplicationShutdown(): void {
    this.disconnect();
  }
}
