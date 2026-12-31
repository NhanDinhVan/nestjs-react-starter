import { HttpStatus } from '@nestjs/common';

import { ERROR_CODE } from '@base/contracts';

export const ERROR_MESSAGES = {
  INVALID_CREDENTIALS: 'Wrong email or password',
  INVALID_LINK: 'The link is invalid or has expired',
  TOO_MANY_REQUESTS: 'Too many attempts, try again later',
  DATABASE_UNREACHABLE: 'Database is not reachable',
  REDIS_UNREACHABLE: 'Redis is not reachable',
} as const;

export const ERROR_CODE_BY_STATUS: Partial<Record<number, ERROR_CODE>> = {
  [HttpStatus.BAD_REQUEST]: ERROR_CODE.INVALID_INPUT,
  [HttpStatus.UNAUTHORIZED]: ERROR_CODE.NOT_LOGGED_IN,
  [HttpStatus.FORBIDDEN]: ERROR_CODE.CROSS_ORIGIN_REFUSED,
  [HttpStatus.TOO_MANY_REQUESTS]: ERROR_CODE.TOO_MANY_REQUESTS,
};
