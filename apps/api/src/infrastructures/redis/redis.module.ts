import { BullModule } from '@nestjs/bullmq';
import { Module } from '@nestjs/common';

import { configs } from '@configs';
import { RedisClient } from './redis.client.js';

@Module({
  imports: [
    // Queues need connections of their own, because a worker waits on Redis for its next job.
    BullModule.forRoot({ connection: { url: configs.REDIS_URL } }),
  ],
  providers: [RedisClient],
  exports: [RedisClient],
})
export class RedisModule {}
