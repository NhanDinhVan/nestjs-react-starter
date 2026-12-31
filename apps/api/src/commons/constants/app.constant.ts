import { minutes } from '@nestjs/throttler';

// Waits about 1, 2, 4 and 8 minutes, each shortened by up to half so retries do not come at once.
export const MAIL_RETRY = {
  attempts: 5,
  backoff: { type: 'exponential', delay: minutes(1), jitter: 0.5 },
};
