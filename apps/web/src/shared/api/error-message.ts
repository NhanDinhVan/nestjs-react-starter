import { ERROR_CODE } from '@base/contracts';
import { ApiError } from './api-error';

const ERROR_MESSAGES: Partial<Record<ERROR_CODE, string>> = {
  [ERROR_CODE.INVALID_CREDENTIALS]: 'Wrong email or password.',
  [ERROR_CODE.TOO_MANY_REQUESTS]: 'Too many attempts. Wait a while, then try again.',
};

export function convertErrorToMessage(error: Error): string {
  const message = error instanceof ApiError && error.code && ERROR_MESSAGES[error.code];

  return message || 'Something went wrong. Please try again.';
}
