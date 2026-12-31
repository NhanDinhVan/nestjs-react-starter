import { randomUUID } from 'node:crypto';

import { Logger, ServiceUnavailableException } from '@nestjs/common';
import type { ThrottlerStorage } from '@nestjs/throttler';

import { ERROR_MESSAGES } from '@commons/constants';
import type { RedisClient } from '@infrastructures/redis/redis.client.js';

type ThrottlerStorageRecord = Awaited<ReturnType<ThrottlerStorage['increment']>>;

/**
 * Keeps the time of every attempt in a sorted set. Redis runs the script as one step, so attempts
 * sent at the same moment cannot all pass before the first one is counted.
 */
const COUNT_ATTEMPT_SCRIPT = `
  local key, now, ttl, limit, id = KEYS[1], tonumber(ARGV[1]), tonumber(ARGV[2]), tonumber(ARGV[3]), ARGV[4]

  redis.call('ZREMRANGEBYSCORE', key, 0, now - ttl)

  local isBlocked = redis.call('ZCARD', key) >= limit

  if not isBlocked then
    redis.call('ZADD', key, now, id)
    redis.call('PEXPIRE', key, ttl)
  end

  local oldest = redis.call('ZRANGE', key, 0, 0, 'WITHSCORES')

  return { redis.call('ZCARD', key), isBlocked and 1 or 0, tonumber(oldest[2]) }
`;

export class AuthLimitStore implements ThrottlerStorage {
  private readonly logger = new Logger(AuthLimitStore.name);

  constructor(private readonly redisClient: RedisClient) {}

  async increment(key: string, ttl: number, limit: number): Promise<ThrottlerStorageRecord> {
    const now = Date.now();
    const [attempts, isBlocked, oldestAttempt] = await this.countAttempt(key, now, ttl, limit);
    const secondsUntilNextAttempt = Math.ceil((oldestAttempt + ttl - now) / 1000);

    return {
      totalHits: attempts,
      timeToExpire: secondsUntilNextAttempt,
      isBlocked: Boolean(isBlocked),
      timeToBlockExpire: isBlocked ? secondsUntilNextAttempt : 0,
    };
  }

  private async countAttempt(
    key: string,
    now: number,
    ttl: number,
    limit: number,
  ): Promise<[attempts: number, isBlocked: number, oldestAttempt: number]> {
    try {
      const result = await this.redisClient.eval(
        COUNT_ATTEMPT_SCRIPT,
        1,
        `auth-limit:${key}`,
        now,
        ttl,
        limit,
        randomUUID(),
      );

      return result as [number, number, number];
    } catch (error) {
      this.logger.error(ERROR_MESSAGES.REDIS_UNREACHABLE, error);

      throw new ServiceUnavailableException(ERROR_MESSAGES.REDIS_UNREACHABLE);
    }
  }
}
