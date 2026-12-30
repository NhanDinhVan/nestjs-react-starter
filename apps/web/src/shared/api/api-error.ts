import type { ERROR_CODE } from '@base/contracts';

export class ApiError extends Error {
  constructor(
    readonly status: number,
    message: string,
    readonly code?: ERROR_CODE,
  ) {
    super(message);
    this.name = 'ApiError';
  }
}
