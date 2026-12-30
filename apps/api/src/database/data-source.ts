import { existsSync } from 'node:fs';
import { join } from 'node:path';

import { DataSource } from 'typeorm';

import { envSchema } from '@src/config/index.js';
import { createDatabaseOptions } from './database.options.js';

// Entry point for the TypeORM CLI only; it runs from dist/. The API uses DatabaseModule.
const envFile = join(import.meta.dirname, '../../.env');
if (existsSync(envFile)) {
  process.loadEnvFile(envFile);
}

const { DATABASE_URL } = envSchema.parse(process.env);

export default new DataSource({
  ...createDatabaseOptions(DATABASE_URL),
  migrations: [join(import.meta.dirname, 'migrations/*.js')],
});
