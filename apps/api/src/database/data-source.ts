import { existsSync } from 'node:fs';
import { join } from 'node:path';

import { DataSource } from 'typeorm';

import { envSchema } from '@configs';
import { buildDatabaseOptions } from './database.options.js';

const envFile = join(import.meta.dirname, '../../.env');

if (existsSync(envFile)) {
  process.loadEnvFile(envFile);
}

const { DATABASE_URL } = envSchema.pick({ DATABASE_URL: true }).parse(process.env);

export default new DataSource({
  ...buildDatabaseOptions(DATABASE_URL),
  migrations: [join(import.meta.dirname, 'migrations/*.js')],
});
