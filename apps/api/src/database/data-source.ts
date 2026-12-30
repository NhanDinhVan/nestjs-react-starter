import { existsSync } from 'node:fs';
import { join } from 'node:path';

import { DataSource } from 'typeorm';

import { envSchema } from '../config/env.js';
import { createDatabaseOptions } from './database.options.js';

// Entry point for the TypeORM CLI only; it runs from dist/. The API uses DatabaseModule.
const envFile = join(import.meta.dirname, '../../.env');
if (existsSync(envFile)) {
  process.loadEnvFile(envFile);
}

const { DATABASE_URL } = envSchema.parse(process.env);

export default new DataSource({
  ...createDatabaseOptions(DATABASE_URL),
  entities: [join(import.meta.dirname, '../modules/**/*.entity.js')],
  migrations: [join(import.meta.dirname, 'migrations/*.js')],
});
