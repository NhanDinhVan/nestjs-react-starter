import { existsSync } from 'node:fs';
import { join } from 'node:path';

import { z } from 'zod';

const ENV_FILE = join(import.meta.dirname, '../../.env');
const MAIL_FROM_PATTERN = /^([^<>]+ <[^<>\s@]+@[^<>\s@]+>|[^<>\s@]+@[^<>\s@]+)$/;

const envSchema = z.object({
  NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
  PORT: z.coerce.number().int().min(1).max(65_535).default(3000),
  TRUSTED_PROXY_COUNT: z.coerce.number().int().min(0).default(0),
  DATABASE_URL: z.url({ protocol: /^postgres(ql)?$/ }),
  REDIS_URL: z.url({ protocol: /^rediss?$/ }),
  WEB_URL: z.url({ protocol: /^https?$/ }),
  SMTP_URL: z.url({ protocol: /^smtps?$/ }),
  SMTP_START_TLS: z.enum(['required', 'never']).optional(),
  MAIL_FROM: z.string().regex(MAIL_FROM_PATTERN),
});

export const configs = loadConfigs();

function loadConfigs(): z.infer<typeof envSchema> {
  if (existsSync(ENV_FILE)) {
    process.loadEnvFile(ENV_FILE);
  }

  const { data, error } = envSchema.safeParse(process.env);

  if (error) {
    throw new Error(`Invalid environment variables:\n${z.prettifyError(error)}`);
  }

  return data;
}
