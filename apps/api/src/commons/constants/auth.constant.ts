import { days, hours, minutes } from '@nestjs/throttler';

export const SESSION_IDLE_TTL = '7d';
export const SESSION_ABSOLUTE_TTL = '30d';
export const LINK_TTL = '1h';

export const ABANDONED_PENDING_USER_AGE = days(7);

export const LOGIN_LIMIT = { limit: 5, ttl: minutes(15), blockDuration: 0 };
export const LINK_LIMIT_PER_EMAIL = { limit: 3, ttl: hours(1), blockDuration: 0 };
export const LINK_LIMIT_PER_IP = { limit: 10, ttl: hours(1), blockDuration: 0 };
